const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "task",
        "attendance",
        "leave",
        "payroll",
        "client",
        "performance",
        "custom",
      ],
      default: "task",
    },
    description: {
      type: String,
      trim: true,
    },
    dataSource: {
      type: String,
      required: true,
      enum: [
        "tasks",
        "attendance",
        "leaves",
        "payroll",
        "clients",
        "users",
        "audit",
      ],
      default: "tasks",
    },
    filters: {
      clientName: { type: String },
      employeeName: { type: String },
      employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      clientId: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
      dateRange: {
        startDate: { type: Date },
        endDate: { type: Date },
      },
      status: { type: String },
      department: { type: String },
      customFilters: { type: mongoose.Schema.Types.Mixed },
    },
    reportData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "auto_approved"],
      default: "auto_approved",
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    rejectionReason: {
      type: String,
      trim: true,
    },
    isManual: {
      type: Boolean,
      default: false,
    },
    isScheduled: {
      type: Boolean,
      default: false,
    },
    scheduleConfig: {
      frequency: {
        type: String,
        enum: ["daily", "weekly", "monthly", "quarterly"],
        default: "monthly",
      },
      nextRun: { type: Date },
      lastRun: { type: Date },
      isActive: { type: Boolean, default: true },
    },
    exportFormat: {
      type: String,
      enum: ["pdf", "excel", "csv", "json"],
      default: "pdf",
    },
    visibility: {
      type: String,
      enum: ["public", "team", "private"],
      default: "private",
    },
    sharedWith: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    tags: [{ type: String }],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
reportSchema.index({ type: 1, generatedBy: 1 });
reportSchema.index({ "filters.clientId": 1 });
reportSchema.index({ "filters.employeeId": 1 });
reportSchema.index({
  "filters.dateRange.startDate": 1,
  "filters.dateRange.endDate": 1,
});
reportSchema.index({ approvalStatus: 1 });
reportSchema.index({ createdAt: -1 });

// Virtual for formatted date range
reportSchema.virtual("formattedDateRange").get(function () {
  if (this.filters.dateRange.startDate && this.filters.dateRange.endDate) {
    return `${this.filters.dateRange.startDate.toDateString()} - ${this.filters.dateRange.endDate.toDateString()}`;
  }
  return "All time";
});

// Method to check if report needs approval
reportSchema.methods.needsApproval = function () {
  return this.isManual && this.approvalStatus === "pending";
};

// Method to check if user can view this report
reportSchema.methods.canUserView = function (userId, userRole) {
  if (this.visibility === "public") return true;
  if (this.generatedBy.toString() === userId.toString()) return true;
  if (this.sharedWith.includes(userId)) return true;
  if (userRole === "admin") return true;
  if (userRole === "manager" && this.visibility === "team") return true;
  return false;
};

module.exports = mongoose.model("Report", reportSchema);
