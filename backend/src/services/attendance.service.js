const dayjs = require("dayjs");
const mongoose = require("mongoose");
const { Attendance } = require("../models/Attendance");
const PayrollConfig = require("../models/PayrollConfig");
const { User } = require("../models/User");

class AttendanceService {
  constructor() {
    this.defaultConfig = {
      officialStart: "10:00",
      officialEnd: "19:00",
      graceMinutes: 15,
      expectedHours: 8,
      halfDayThreshold: 4, // Hours required for half day
      latePenaltyPerMinute: 0,
      overtimeBonusPerHour: 0,
    };
  }

  async getConfig() {
    const config = (await PayrollConfig.findOne()) || {};
    return { ...this.defaultConfig, ...config };
  }

  getOfficialTimes(config, date) {
    const d = dayjs(date);
    const [sh, sm] = (config.officialStart || "10:00").split(":").map(Number);
    const [eh, em] = (config.officialEnd || "19:00").split(":").map(Number);
    const start = d.hour(sh).minute(sm).second(0).millisecond(0).toDate();
    const end = d.hour(eh).minute(em).second(0).millisecond(0).toDate();
    return { start, end };
  }

  async processCheckIn(
    userId,
    timestamp = new Date(),
    method = "manual",
    location = null
  ) {
    const config = await this.getConfig();
    const dateKey = dayjs(timestamp).startOf("day").toDate();
    const { start } = this.getOfficialTimes(config, timestamp);

    const graceMs = (config.graceMinutes || 15) * 60 * 1000;
    const wasLate = timestamp.getTime() > start.getTime() + graceMs;
    const lateMs = Math.max(
      0,
      timestamp.getTime() - (start.getTime() + graceMs)
    );
    const lateMinutes = Math.floor(lateMs / (1000 * 60));

    // Check if attendance already exists
    let attendance = await Attendance.findOne({
      user: userId,
      date: dateKey,
    });

    if (attendance && attendance.checkIn) {
      throw new Error("Already checked in for today");
    }

    const attendanceData = {
      user: userId,
      date: dateKey,
      checkIn: timestamp,
      wasLate,
      lateMinutes,
      method,
      workingHours: {
        expected: config.expectedHours || 8,
        actual: 0,
      },
      location: {
        checkInLocation: location,
      },
    };

    if (attendance) {
      // Update existing record
      Object.assign(attendance, attendanceData);
      attendance.updateStatus();
      await attendance.save();
    } else {
      // Create new record
      attendance = new Attendance(attendanceData);
      attendance.updateStatus();
      await attendance.save();
    }

    return attendance;
  }

  async processCheckOut(
    userId,
    timestamp = new Date(),
    method = "manual",
    location = null
  ) {
    const config = await this.getConfig();
    const dateKey = dayjs(timestamp).startOf("day").toDate();
    const { end } = this.getOfficialTimes(config, timestamp);

    const attendance = await Attendance.findOne({
      user: userId,
      date: dateKey,
    });

    if (!attendance || !attendance.checkIn) {
      throw new Error("Not checked in for today");
    }

    if (attendance.checkOut) {
      throw new Error("Already checked out for today");
    }

    attendance.checkOut = timestamp;
    attendance.method = method;
    attendance.location.checkOutLocation = location;

    // Calculate working hours
    const actualHours = attendance.calculateWorkingHours();
    attendance.workingHours.actual = actualHours;
    attendance.totalHours = actualHours;

    // Determine if left early
    attendance.leftEarly = timestamp < end;

    // Calculate overtime
    const expectedEndTime = end.getTime();
    const actualEndTime = timestamp.getTime();
    if (actualEndTime > expectedEndTime) {
      attendance.overtimeHours = Math.max(
        0,
        (actualEndTime - expectedEndTime) / (1000 * 60 * 60)
      );
    }

    // Determine if half day
    attendance.isHalfDay = actualHours < (config.halfDayThreshold || 4);

    // Calculate penalties and bonuses
    await this.calculatePenaltiesAndBonuses(attendance, config);

    // Update status
    attendance.updateStatus();

    await attendance.save();
    return attendance;
  }

  async calculatePenaltiesAndBonuses(attendance, config) {
    let penalty = 0;
    let bonus = 0;
    let penaltyReason = "";
    let bonusReason = "";

    // Late penalty
    if (attendance.wasLate && config.latePenaltyPerMinute > 0) {
      penalty += attendance.lateMinutes * config.latePenaltyPerMinute;
      penaltyReason += `Late by ${attendance.lateMinutes} minutes. `;
    }

    // Early leave penalty
    if (attendance.leftEarly && config.earlyLeavePenalty > 0) {
      penalty += config.earlyLeavePenalty;
      penaltyReason += "Left early. ";
    }

    // Overtime bonus
    if (attendance.overtimeHours > 0 && config.overtimeBonusPerHour > 0) {
      bonus += attendance.overtimeHours * config.overtimeBonusPerHour;
      bonusReason = `Overtime: ${attendance.overtimeHours.toFixed(2)} hours`;
    }

    attendance.penalty = {
      amount: penalty,
      reason: penaltyReason.trim(),
    };

    attendance.bonus = {
      amount: bonus,
      reason: bonusReason,
    };
  }

  async getAttendanceHistory(userId, startDate, endDate, limit = 50) {
    const filter = { user: userId };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    return await Attendance.find(filter)
      .sort({ date: -1 })
      .limit(limit)
      .populate("user", "name email")
      .populate("approvedBy", "name");
  }

  async getMonthlyAttendanceStats(userId, year, month) {
    return await Attendance.getMonthlyStats(userId, year, month);
  }

  async getDailyAttendanceStats(userId, date) {
    try {
      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        return null;
      }
      return await Attendance.getDailyStats(userId, date);
    } catch (err) {
      // Harden against cast and query errors causing 500s
      console.error("getDailyAttendanceStats error:", {
        userId,
        message: err?.message,
      });
      return null;
    }
  }

  async getTeamAttendanceStats(managerUserId, date = new Date()) {
    // Get team members for the manager
    const teamMembers = await User.find({
      reportingManagers: managerUserId,
      isActive: true,
    });

    const startOfDay = dayjs(date).startOf("day").toDate();
    const endOfDay = dayjs(date).endOf("day").toDate();

    const attendanceRecords = await Attendance.find({
      user: { $in: teamMembers.map((m) => m._id) },
      date: { $gte: startOfDay, $lte: endOfDay },
    }).populate("user", "name email");

    const stats = {
      totalTeamMembers: teamMembers.length,
      presentToday: attendanceRecords.filter((r) =>
        ["present", "late"].includes(r.status)
      ).length,
      lateToday: attendanceRecords.filter((r) => r.status === "late").length,
      absentToday: teamMembers.length - attendanceRecords.length,
      onLeaveToday: attendanceRecords.filter((r) => r.status === "on_leave")
        .length,
      attendanceRecords,
    };

    return stats;
  }

  async markAttendanceOverride(adminUserId, targetUserId, date, status, notes) {
    const dateKey = dayjs(date).startOf("day").toDate();

    let attendance = await Attendance.findOne({
      user: targetUserId,
      date: dateKey,
    });

    if (!attendance) {
      attendance = new Attendance({
        user: targetUserId,
        date: dateKey,
        method: "admin_override",
      });
    }

    attendance.status = status;
    attendance.notes = notes;
    attendance.approvedBy = adminUserId;
    attendance.method = "admin_override";

    await attendance.save();
    return attendance;
  }

  async getAttendanceAlerts(userId = null) {
    const today = dayjs().startOf("day").toDate();
    const oneWeekAgo = dayjs().subtract(7, "days").startOf("day").toDate();

    const filter = {
      date: { $gte: oneWeekAgo, $lte: today },
    };

    if (userId) {
      filter.user = userId;
    }

    const recentAttendance = await Attendance.find(filter).populate(
      "user",
      "name email"
    );

    const alerts = [];

    // Group by user
    const userAttendance = {};
    recentAttendance.forEach((record) => {
      const userId = record.user._id.toString();
      if (!userAttendance[userId]) {
        userAttendance[userId] = {
          user: record.user,
          records: [],
        };
      }
      userAttendance[userId].records.push(record);
    });

    // Generate alerts
    Object.values(userAttendance).forEach(({ user, records }) => {
      const presentDays = records.filter((r) =>
        ["present", "late"].includes(r.status)
      ).length;
      const totalDays = records.length;
      const attendancePercentage =
        totalDays > 0 ? (presentDays / totalDays) * 100 : 0;

      if (attendancePercentage < 50) {
        alerts.push({
          type: "critical",
          userId: user._id,
          userName: user.name,
          message: `Critical: ${user.name} has ${attendancePercentage.toFixed(
            1
          )}% attendance (below 50%)`,
          attendancePercentage,
        });
      } else if (attendancePercentage < 75) {
        alerts.push({
          type: "warning",
          userId: user._id,
          userName: user.name,
          message: `Warning: ${user.name} has ${attendancePercentage.toFixed(
            1
          )}% attendance (below 75%)`,
          attendancePercentage,
        });
      }
    });

    return alerts;
  }
}

module.exports = new AttendanceService();
