const mongoose = require("mongoose");

const payrollRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },

    // Calculation method used
    calculationMethod: {
      type: String,
      enum: ["summary", "timetracking"],
      required: true,
    },

    // Earnings breakdown
    earnings: {
      baseSalary: { type: Number, required: true, default: 0 },
      overtime: { type: Number, default: 0 },
      bonuses: { type: Number, default: 0 },
      allowances: { type: Number, default: 0 },
      total: { type: Number, required: true, default: 0 },
    },

    // Deductions breakdown
    deductions: {
      latePenalties: { type: Number, default: 0 },
      leaveDeductions: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
      total: { type: Number, required: true, default: 0 },
    },

    // Net pay calculation
    netPay: {
      type: Number,
      required: true,
      default: 0,
    },

    // Attendance data (for time tracking method)
    attendanceData: {
      totalWorkingDays: { type: Number, default: 0 },
      presentDays: { type: Number, default: 0 },
      absentDays: { type: Number, default: 0 },
      lateMinutes: { type: Number, default: 0 },
      overtimeMinutes: { type: Number, default: 0 },
      halfDays: { type: Number, default: 0 },
    },

    // Leave data
    leaveData: {
      approvedLeaves: { type: Number, default: 0 },
      unapprovedLeaves: { type: Number, default: 0 },
      noNoticeLeaves: { type: Number, default: 0 },
    },

    // Approval workflow
    status: {
      type: String,
      enum: ["draft", "pending_approval", "approved", "rejected", "paid"],
      default: "draft",
    },

    approvalWorkflow: [
      {
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        approvedAt: { type: Date },
        status: { type: String, enum: ["approved", "rejected"] },
        comments: { type: String },
      },
    ],

    // Processing details
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    processedAt: { type: Date },

    // Payment details
    paymentDate: { type: Date },
    paymentMethod: { type: String, enum: ["bank_transfer", "cash", "cheque"] },
    paymentReference: { type: String },

    // Additional notes and comments
    notes: { type: String },

    // Audit fields
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
payrollRecordSchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });
payrollRecordSchema.index({ status: 1 });
payrollRecordSchema.index({ createdAt: -1 });

// Virtual for period display
payrollRecordSchema.virtual("period").get(function () {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return `${months[this.month - 1]} ${this.year}`;
});

// Pre-save middleware to calculate totals
payrollRecordSchema.pre("save", function (next) {
  // Calculate earnings total
  this.earnings.total =
    this.earnings.baseSalary +
    this.earnings.overtime +
    this.earnings.bonuses +
    this.earnings.allowances;

  // Calculate deductions total
  this.deductions.total =
    this.deductions.latePenalties +
    this.deductions.leaveDeductions +
    this.deductions.tax +
    this.deductions.other;

  // Calculate net pay
  this.netPay = this.earnings.total - this.deductions.total;

  next();
});

module.exports = mongoose.model("PayrollRecord", payrollRecordSchema);
