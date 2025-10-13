/**
 * Password validation utilities for enhanced security
 */

/**
 * Validate password strength according to security requirements
 * @param {string} password - The password to validate
 * @returns {Object} - Validation result with isValid flag and errors array
 */
function validatePasswordStrength(password) {
  const errors = [];

  // Check minimum length
  if (!password || password.length < 8) {
    errors.push("Password must be at least 8 characters long");
  }

  // Check maximum length (prevent DoS attacks)
  if (password && password.length > 128) {
    errors.push("Password must not exceed 128 characters");
  }

  // Check for uppercase letter
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  // Check for lowercase letter
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  // Check for number
  if (!/\d/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  // Check for special character
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push(
      "Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;':\",./<>?)"
    );
  }

  // Check for common weak patterns
  const commonPatterns = [
    /(.)\1{2,}/, // Three or more consecutive identical characters
    /123456|654321|abcdef|qwerty|password|admin|user/i, // Common sequences
  ];

  for (const pattern of commonPatterns) {
    if (pattern.test(password)) {
      errors.push(
        "Password contains common patterns that are easily guessable"
      );
      break;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    strength: calculatePasswordStrength(password),
  };
}

/**
 * Calculate password strength score (0-100)
 * @param {string} password - The password to evaluate
 * @returns {Object} - Strength score and level
 */
function calculatePasswordStrength(password) {
  if (!password) return { score: 0, level: "Very Weak" };

  let score = 0;

  // Length bonus
  score += Math.min(password.length * 4, 25);

  // Character variety bonus
  if (/[a-z]/.test(password)) score += 5;
  if (/[A-Z]/.test(password)) score += 5;
  if (/\d/.test(password)) score += 5;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 10;

  // Complexity bonus
  const uniqueChars = new Set(password).size;
  score += Math.min(uniqueChars * 2, 20);

  // Pattern penalties
  if (/(.)\1{2,}/.test(password)) score -= 10; // Repeated characters
  if (/123456|654321|abcdef|qwerty/i.test(password)) score -= 20; // Common patterns

  // Ensure score is within bounds
  score = Math.max(0, Math.min(100, score));

  let level;
  if (score < 30) level = "Very Weak";
  else if (score < 50) level = "Weak";
  else if (score < 70) level = "Fair";
  else if (score < 85) level = "Good";
  else level = "Strong";

  return { score, level };
}

/**
 * Generate a secure random password
 * @param {number} length - Password length (default: 12)
 * @returns {string} - Generated password
 */
function generateSecurePassword(length = 12) {
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*()_+-=[]{}|;':\",./<>?";

  const allChars = uppercase + lowercase + numbers + symbols;

  let password = "";

  // Ensure at least one character from each category
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  // Fill remaining length with random characters
  for (let i = 4; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle the password to avoid predictable patterns
  return password
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
}

/**
 * Check if password has been used recently (for password history)
 * @param {string} userId - User ID
 * @param {string} newPassword - New password to check
 * @returns {Promise<boolean>} - True if password was used recently
 */
async function checkPasswordHistory(userId, newPassword) {
  // This would typically check against a password history collection
  // For now, we'll implement a basic check against current password
  const { User } = require("../models/User");
  const bcrypt = require("bcryptjs");

  try {
    const user = await User.findById(userId).select("+password");
    if (!user) return false;

    // Check if new password matches current password
    const isSameAsCurrent = await bcrypt.compare(newPassword, user.password);
    return isSameAsCurrent;
  } catch (error) {
    console.error("Error checking password history:", error);
    return false;
  }
}

module.exports = {
  validatePasswordStrength,
  calculatePasswordStrength,
  generateSecurePassword,
  checkPasswordHistory,
};
