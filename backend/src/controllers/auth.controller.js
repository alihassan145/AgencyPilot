const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { User, ROLES } = require("../models/User");
const { asyncHandler } = require("../utils/asyncHandler");
const { AuditService } = require("../services/audit.service");
const {
  trackFailedLogin,
  checkAccountLockout,
} = require("../middleware/securityMonitoring");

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
  const user = await User.findById(req.user.id).select("+password");
  if (!user) return res.status(404).json({ message: "User not found" });
  const ok = await user.comparePassword(currentPassword);
  if (!ok)
    return res.status(400).json({ message: "Current password incorrect" });

  user.password = newPassword;
  user.mustChangePassword = false; // Clear force change flag if set
  await user.save();

  // Log password change
  await AuditService.logPasswordChange(user._id, req);

  res.json({ message: "Password updated" });
});

const adminResetPassword = asyncHandler(async (req, res) => {
  try {
    const { userId, newPassword } = req.body;
    const target = await User.findById(userId).select("+password");
    if (!target) return res.status(404).json({ message: "User not found" });
    target.password = newPassword;
    await target.save();
    res.json({ message: "Password reset" });
  } catch (error) {
    console.error("Error resetting password:", error);
    res
      .status(500)
      .json({ message: "Failed to reset password", error: error.message });
  }
});

module.exports = { register, login, changePassword, adminResetPassword };
