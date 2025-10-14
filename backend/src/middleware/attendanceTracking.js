const dayjs = require("dayjs");
const attendanceService = require("../services/attendance.service");
const { User } = require("../models/User");

/**
 * Middleware to automatically track user login/logout for attendance
 */
const autoAttendanceTracking = async (req, res, next) => {
  // Only track for authenticated users with employee+ roles
  if (!req.user || !["employee", "manager", "admin"].includes(req.user.role)) {
    return next();
  }

  try {
    // Get user settings for auto attendance
    const user = await User.findById(req.user.id);
    if (!user || !user.attendanceSettings?.autoCheckIn) {
      return next();
    }

    // Check if this is a login event (first request of the day)
    const today = dayjs().startOf("day").toDate();
    const existingAttendance = await attendanceService.getDailyAttendanceStats(
      req.user.id,
      today
    );

    // Auto check-in if not already checked in
    if (!existingAttendance || !existingAttendance.checkIn) {
      try {
        await attendanceService.processCheckIn(
          req.user.id,
          new Date(),
          "automatic",
          req.ip || "unknown"
        );
        console.log(`Auto check-in processed for user ${req.user.id}`);
      } catch (error) {
        // Don't fail the request if auto check-in fails
        console.error("Auto check-in failed:", error.message);
      }
    }

    next();
  } catch (error) {
    // Don't fail the request if attendance tracking fails
    console.error("Attendance tracking middleware error:", error);
    next();
  }
};

/**
 * Middleware to validate attendance permissions
 */
const validateAttendancePermissions = (req, res, next) => {
  const { employee } = req.query;
  const { userId } = req.body || {};
  const targetUserId = employee || userId;

  // Employees can only access their own attendance
  if (
    req.user.role === "employee" &&
    targetUserId &&
    targetUserId !== req.user.id
  ) {
    return res.status(403).json({
      success: false,
      message:
        "Access denied. You can only access your own attendance records.",
    });
  }

  // Managers can access their team members' attendance
  if (req.user.role === "manager" && targetUserId) {
    // This would need to be enhanced with actual team member validation
    // For now, we'll allow managers to access any user's attendance
    // In a real implementation, you'd check if the target user reports to this manager
  }

  // Admins can access anyone's attendance (no additional validation needed)

  next();
};

/**
 * Middleware to add attendance context to requests
 */
const addAttendanceContext = async (req, res, next) => {
  if (!req.user) {
    return next();
  }

  try {
    // Add current attendance status to request context
    const today = new Date();
    const currentAttendance = await attendanceService.getDailyAttendanceStats(
      req.user.id,
      today
    );

    req.attendanceContext = {
      isCheckedIn:
        currentAttendance &&
        currentAttendance.checkIn &&
        !currentAttendance.checkOut,
      todayAttendance: currentAttendance,
      canCheckIn: !currentAttendance || !currentAttendance.checkIn,
      canCheckOut:
        currentAttendance &&
        currentAttendance.checkIn &&
        !currentAttendance.checkOut,
    };

    next();
  } catch (error) {
    console.error("Error adding attendance context:", error);
    next();
  }
};

/**
 * Middleware to handle auto logout after inactivity
 * This is a placeholder for future implementation
 */
const handleAutoLogout = (req, res, next) => {
  // Future implementation for auto-logout after 5-10 minutes inactivity
  // This would require session tracking and WebSocket connections
  // For now, just pass through
  next();
};

/**
 * Middleware to validate attendance grace period
 */
const validateGracePeriod = async (req, res, next) => {
  if (req.path !== "/check-in" && req.path !== "/check-out") {
    return next();
  }

  try {
    const config = await attendanceService.getConfig();
    const now = new Date();
    const { start, end } = attendanceService.getOfficialTimes(config, now);

    // Add grace period information to request
    req.gracePeriod = {
      officialStart: start,
      officialEnd: end,
      graceMinutes: config.graceMinutes || 15,
      isWithinGracePeriod:
        now.getTime() <= start.getTime() + config.graceMinutes * 60 * 1000,
    };

    next();
  } catch (error) {
    console.error("Error validating grace period:", error);
    next();
  }
};

module.exports = {
  autoAttendanceTracking,
  validateAttendancePermissions,
  addAttendanceContext,
  handleAutoLogout,
  validateGracePeriod,
};
