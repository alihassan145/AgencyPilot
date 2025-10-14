const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: Date, required: true },
    checkIn: { type: Date },
    checkOut: { type: Date },
    totalHours: { type: Number, default: 0 },
    wasLate: { type: Boolean, default: false },
    leftEarly: { type: Boolean, default: false },
    overtimeHours: { type: Number, default: 0 },
    lateMinutes: { type: Number, default: 0 },

    // Enhanced fields for comprehensive tracking
    status: {
      type: String,
      enum: ["present", "absent", "half_day", "late", "on_leave"],
      default: "absent",
    },
    workingHours: {
      expected: { type: Number, default: 8 }, // Expected working hours per day
      actual: { type: Number, default: 0 }, // Actual working hours
    },
    breaks: [
      {
        startTime: { type: Date },
        endTime: { type: Date },
        duration: { type: Number, default: 0 }, // in minutes
        type: {
          type: String,
          enum: ["lunch", "tea", "other"],
          default: "other",
        },
      },
    ],
    location: {
      checkInLocation: { type: String }, // For future GPS tracking
      checkOutLocation: { type: String },
    },
    method: {
      type: String,
      enum: ["automatic", "manual", "admin_override"],
      default: "manual",
    },
    notes: { type: String }, // For admin notes or employee explanations
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isHalfDay: { type: Boolean, default: false },
    penalty: {
      amount: { type: Number, default: 0 },
      reason: { type: String },
    },
    bonus: {
      amount: { type: Number, default: 0 },
      reason: { type: String },
    },
  },
  { timestamps: true }
);

// Add indexes for better query performance
attendanceSchema.index({ user: 1, date: 1 }, { unique: true });
attendanceSchema.index({ user: 1, date: -1 });
attendanceSchema.index({ date: -1 });
attendanceSchema.index({ status: 1 });

// Instance methods for calculations
attendanceSchema.methods.calculateWorkingHours = function () {
  if (!this.checkIn || !this.checkOut) {
    return 0;
  }

  const totalMs = this.checkOut.getTime() - this.checkIn.getTime();
  const breakMs = this.breaks.reduce((total, breakItem) => {
    if (breakItem.startTime && breakItem.endTime) {
      return (
        total + (breakItem.endTime.getTime() - breakItem.startTime.getTime())
      );
    }
    return total;
  }, 0);

  const workingMs = totalMs - breakMs;
  return Math.max(0, workingMs / (1000 * 60 * 60)); // Convert to hours
};

attendanceSchema.methods.updateStatus = function () {
  if (!this.checkIn) {
    this.status = "absent";
  } else if (this.isHalfDay) {
    this.status = "half_day";
  } else if (this.wasLate) {
    this.status = "late";
  } else {
    this.status = "present";
  }
};

// Static methods for statistics
attendanceSchema.statics.getMonthlyStats = async function (
  userId,
  year,
  month
) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  const records = await this.find({
    user: userId,
    date: { $gte: startDate, $lte: endDate },
  });

  const stats = {
    totalDays: records.length,
    presentDays: records.filter((r) => ["present", "late"].includes(r.status))
      .length,
    lateDays: records.filter((r) => r.status === "late").length,
    halfDays: records.filter((r) => r.status === "half_day").length,
    absentDays: records.filter((r) => r.status === "absent").length,
    totalHours: records.reduce((sum, r) => sum + (r.totalHours || 0), 0),
    averageHours: 0,
    attendancePercentage: 0,
  };

  if (stats.totalDays > 0) {
    stats.averageHours = stats.totalHours / stats.totalDays;
    stats.attendancePercentage = (stats.presentDays / stats.totalDays) * 100;
  }

  return stats;
};

attendanceSchema.statics.getDailyStats = async function (userId, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  return await this.findOne({
    user: userId,
    date: { $gte: startOfDay, $lte: endOfDay },
  }).lean();
};

const Attendance = mongoose.model("Attendance", attendanceSchema);

module.exports = { Attendance };
