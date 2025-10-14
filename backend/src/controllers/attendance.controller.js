const dayjs = require("dayjs");
const { Attendance } = require("../models/Attendance");
const attendanceService = require("../services/attendance.service");
const { asyncHandler } = require("../utils/asyncHandler");

// Enhanced check-in with service integration
const checkIn = asyncHandler(async (req, res) => {
  const { timestamp, location } = req.body;
  const checkInTime = timestamp ? new Date(timestamp) : new Date();

  try {
    const attendance = await attendanceService.processCheckIn(
      req.user.id,
      checkInTime,
      "manual",
      location
    );

    res.json({
      success: true,
      message: "Checked in successfully",
      data: attendance,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Enhanced check-out with service integration
const checkOut = asyncHandler(async (req, res) => {
  const { timestamp, location } = req.body;
  const checkOutTime = timestamp ? new Date(timestamp) : new Date();

  try {
    const attendance = await attendanceService.processCheckOut(
      req.user.id,
      checkOutTime,
      "manual",
      location
    );

    res.json({
      success: true,
      message: "Checked out successfully",
      data: attendance,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Enhanced attendance listing with better filtering
const listAttendance = asyncHandler(async (req, res) => {
  const { employee, from, to, limit = 50 } = req.query;
  let targetUserId = req.user.id;

  // Role-based access control
  if (req.user.role === "admin" && employee) {
    targetUserId = employee;
  } else if (req.user.role === "manager") {
    // Managers can view their team members' attendance
    targetUserId = employee || req.user.id;
  }

  try {
    const attendance = await attendanceService.getAttendanceHistory(
      targetUserId,
      from,
      to,
      parseInt(limit)
    );

    res.json({
      success: true,
      data: attendance,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get current attendance status
const getCurrentStatus = asyncHandler(async (req, res) => {
  try {
    const userId = req.user?.id;
    const today = new Date();

    if (!userId) {
      // If user is missing, return safe default to avoid 500s
      return res.status(200).json({
        success: true,
        data: { status: "absent", message: "Not checked in today" },
      });
    }

    const attendance = await attendanceService.getDailyAttendanceStats(
      userId,
      today
    );

    return res.json({
      success: true,
      data: attendance || { status: "absent", message: "Not checked in today" },
    });
  } catch (error) {
    // Log error details to help diagnose 500s while keeping UI responsive
    console.error("Attendance getCurrentStatus error:", {
      userId: req.user?.id,
      message: error?.message,
      stack: error?.stack,
    });

    // Return a safe default instead of propagating a 500
    return res.status(200).json({
      success: true,
      data: { status: "absent", message: "Not checked in today" },
    });
  }
});

// Get monthly attendance statistics
const getMonthlyStats = asyncHandler(async (req, res) => {
  const { year, month, employee } = req.query;
  const currentYear = year ? parseInt(year) : new Date().getFullYear();
  const currentMonth = month ? parseInt(month) : new Date().getMonth() + 1;

  let targetUserId = req.user.id;
  if ((req.user.role === "admin" || req.user.role === "manager") && employee) {
    targetUserId = employee;
  }

  try {
    const stats = await attendanceService.getMonthlyAttendanceStats(
      targetUserId,
      currentYear,
      currentMonth
    );

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get team attendance stats (for managers)
const getTeamStats = asyncHandler(async (req, res) => {
  if (req.user.role !== "manager" && req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Manager or Admin role required.",
    });
  }

  const { date } = req.query;
  const targetDate = date ? new Date(date) : new Date();

  try {
    const stats = await attendanceService.getTeamAttendanceStats(
      req.user.id,
      targetDate
    );

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Admin override attendance
const markAttendanceOverride = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin role required.",
    });
  }

  const { userId, date, status, notes } = req.body;

  if (!userId || !date || !status) {
    return res.status(400).json({
      success: false,
      message: "User ID, date, and status are required",
    });
  }

  try {
    const attendance = await attendanceService.markAttendanceOverride(
      req.user.id,
      userId,
      date,
      status,
      notes
    );

    res.json({
      success: true,
      message: "Attendance marked successfully",
      data: attendance,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Get attendance alerts
const getAttendanceAlerts = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin" && req.user.role !== "manager") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Manager or Admin role required.",
    });
  }

  try {
    const userId = req.user.role === "manager" ? req.user.id : null;
    const alerts = await attendanceService.getAttendanceAlerts(userId);

    res.json({
      success: true,
      data: alerts,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// Add break time
const addBreak = asyncHandler(async (req, res) => {
  const { type = "other", startTime, endTime } = req.body;
  const today = dayjs().startOf("day").toDate();

  try {
    const attendance = await Attendance.findOne({
      user: req.user.id,
      date: today,
    });

    if (!attendance) {
      return res.status(400).json({
        success: false,
        message: "No attendance record found for today",
      });
    }

    const breakRecord = {
      startTime: startTime ? new Date(startTime) : new Date(),
      endTime: endTime ? new Date(endTime) : null,
      type,
    };

    if (breakRecord.startTime && breakRecord.endTime) {
      const duration =
        (breakRecord.endTime - breakRecord.startTime) / (1000 * 60); // minutes
      breakRecord.duration = duration;
    }

    attendance.breaks.push(breakRecord);
    await attendance.save();

    res.json({
      success: true,
      message: "Break time added successfully",
      data: attendance,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = {
  checkIn,
  checkOut,
  listAttendance,
  getCurrentStatus,
  getMonthlyStats,
  getTeamStats,
  markAttendanceOverride,
  getAttendanceAlerts,
  addBreak,
};
