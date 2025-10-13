const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { User, ROLES } = require("../models/User");
const { asyncHandler } = require("../utils/asyncHandler");
const { AuditService } = require("../services/audit.service");
const {
  trackFailedLogin,
  checkAccountLockout,
} = require("../middleware/securityMonitoring");
const {
  validatePasswordStrength,
  generateSecurePassword,
  checkPasswordHistory,
} = require("../utils/passwordValidation");

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
}

const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role = "employee",
    department,
    reportingManagers,
    client,
  } = req.body;
  if (!ROLES.includes(role))
    return res.status(400).json({ message: "Invalid role" });
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ message: "Email already in use" });
  const user = await User.create({
    name,
    email,
    password,
    role,
    department,
    reportingManagers,
    client,
  });
  res.status(201).json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Check if account is locked before attempting login
  const lockoutStatus = await checkAccountLockout(email);
  if (lockoutStatus.locked) {
    return res.status(423).json({
      message: lockoutStatus.message,
      lockedUntil: lockoutStatus.expiresAt,
    });
  }

  const user = await User.findOne({ email }).select(
    "+password +isLocked +lockoutExpires"
  );

  if (!user) {
    // Track failed login attempt
    const result = await trackFailedLogin(email, req);
    return res.status(401).json({
      message: "Invalid credentials",
      attemptsRemaining: result.attemptsRemaining,
    });
  }

  const ok = await user.comparePassword(password);
  if (!ok) {
    // Track failed login attempt
    const result = await trackFailedLogin(email, req);
    if (result.locked) {
      return res.status(423).json({ message: result.message });
    }
    return res.status(401).json({
      message: "Invalid credentials",
      attemptsRemaining: result.attemptsRemaining,
    });
  }

  // Check if user account is active
  if (!user.isActive) {
    return res.status(403).json({ message: "Account is deactivated" });
  }

  // Update last login
  user.lastLogin = new Date();
  user.failedLoginAttempts = 0; // Reset failed attempts on successful login
  user.lastFailedLogin = null;
  await user.save();

  // Log successful login
  await AuditService.logLoginSuccess(user._id, req);

  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Validate password strength
  const validation = validatePasswordStrength(newPassword);
  if (!validation.isValid) {
    return res.status(400).json({
      message: "Password does not meet security requirements",
      errors: validation.errors,
      strength: validation.strength,
    });
  }

  const user = await User.findById(req.user.id).select("+password");
  if (!user) return res.status(404).json({ message: "User not found" });

  const ok = await user.comparePassword(currentPassword);
  if (!ok)
    return res.status(400).json({ message: "Current password incorrect" });

  // Check password history (prevent reuse of current password)
  const isReused = await checkPasswordHistory(user._id, newPassword);
  if (isReused) {
    return res.status(400).json({
      message:
        "Cannot reuse current password. Please choose a different password.",
    });
  }

  user.password = newPassword;
  user.mustChangePassword = false; // Clear force change flag if set
  await user.save();

  // Log password change
  await AuditService.logPasswordChange(user._id, req);

  res.json({
    message: "Password updated successfully",
    strength: validation.strength,
  });
});

const adminResetPassword = asyncHandler(async (req, res) => {
  try {
    const { userId, newPassword, mustChangePassword = true } = req.body;

    let passwordToSet = newPassword;
    let generatedPassword = null;

    // Generate secure password if not provided
    if (!passwordToSet) {
      passwordToSet = generateSecurePassword(12);
      generatedPassword = passwordToSet;
    } else {
      // Validate provided password strength
      const validation = validatePasswordStrength(passwordToSet);
      if (!validation.isValid) {
        return res.status(400).json({
          message: "Password does not meet security requirements",
          errors: validation.errors,
          strength: validation.strength,
        });
      }
    }

    const target = await User.findById(userId).select("+password");
    if (!target) return res.status(404).json({ message: "User not found" });

    target.password = passwordToSet;
    target.mustChangePassword = mustChangePassword;
    await target.save();

    // Log password reset
    await AuditService.logPasswordReset(userId, req.user.id, req);

    const response = { message: "Password reset successfully" };
    if (generatedPassword) {
      response.newPassword = generatedPassword;
      response.note = "User must change password on next login";
    }

    res.json(response);
  } catch (error) {
    console.error("Error resetting password:", error);
    res
      .status(500)
      .json({ message: "Failed to reset password", error: error.message });
  }
});

/**
 * Validate password strength without changing it
 */
const validatePassword = asyncHandler(async (req, res) => {
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({ message: "Password is required" });
  }

  const validation = validatePasswordStrength(password);

  res.json({
    isValid: validation.isValid,
    errors: validation.errors,
    strength: validation.strength,
  });
});

/**
 * Force password change for users with mustChangePassword flag
 */
const forcePasswordChange = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select(
    "+password +mustChangePassword"
  );
  if (!user) return res.status(404).json({ message: "User not found" });

  // Verify this user actually needs to change password
  if (!user.mustChangePassword) {
    return res.status(400).json({ message: "Password change not required" });
  }

  // Validate current password
  const ok = await user.comparePassword(currentPassword);
  if (!ok) {
    return res.status(400).json({ message: "Current password incorrect" });
  }

  // Validate new password strength
  const validation = validatePasswordStrength(newPassword);
  if (!validation.isValid) {
    return res.status(400).json({
      message: "Password does not meet security requirements",
      errors: validation.errors,
      strength: validation.strength,
    });
  }

  // Check password history
  const isReused = await checkPasswordHistory(user._id, newPassword);
  if (isReused) {
    return res.status(400).json({
      message:
        "Cannot reuse current password. Please choose a different password.",
    });
  }

  // Update password and clear force change flag
  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();

  // Log forced password change
  await AuditService.logPasswordChange(user._id, req, { forced: true });

  res.json({
    message: "Password changed successfully. You can now access the system.",
    strength: validation.strength,
  });
});

module.exports = {
  register,
  login,
  changePassword,
  adminResetPassword,
  validatePassword,
  forcePasswordChange,
};
