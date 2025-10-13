const mongoose = require("mongoose");

const payrollConfigSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Basic salary configuration
    baseSalary: {
      type: Number,
      required: true,
      min: 0,
    },

    // Calculation method preference
    calculationMethod: {
      type: String,
      enum: ["summary", "timetracking"],
      default: "summary",
    },

    // Late penalty configuration
    latePenalty: {
      enabled: { type: Boolean, default: true },
      perMinute: { type: Number, default: 0 },
      perHour: { type: Number, default: 0 },
      perDay: { type: Number, default: 0 },
      graceMinutes: { type: Number, default: 15 }, // Grace period before penalties apply
    },

    // Overtime configuration
    overtime: {
      enabled: { type: Boolean, default: false },
      requiresApproval: { type: Boolean, default: true },
      perMinute: { type: Number, default: 0 },
      perHour: { type: Number, default: 0 },
      perDay: { type: Number, default: 0 },
      maxHoursPerDay: { type: Number, default: 2 }, // Maximum overtime hours per day
      maxHoursPerMonth: { type: Number, default: 40 }, // Maximum overtime hours per month
    },

    // Tax configuration
    tax: {
      enabled: { type: Boolean, default: true },
      threshold: { type: Number, default: 12000 }, // Salary threshold for tax
      amount: { type: Number, default: 200 }, // Fixed tax amount
      percentage: { type: Number, default: 0 }, // Alternative percentage-based tax
    },

    // Leave deduction policy
    leavePolicy: {
      approvedLeave: {
        type: String,
        enum: ["paid", "unpaid", "half_pay"],
        default: "paid",
      },
      unapprovedLeave: {
        type: String,
        enum: ["single_deduction", "double_deduction", "unpaid"],
        default: "single_deduction",
      },
      noNoticeLeave: {
        type: String,
        enum: ["single_deduction", "double_deduction", "unpaid"],
        default: "double_deduction",
      },
      dailySalaryRate: { type: Number }, // Calculated from base salary / working days
    },

    // Allowances configuration
    allowances: {
      transport: { type: Number, default: 0 },
      medical: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      housing: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },

    // Working hours configuration
    workingHours: {
      hoursPerDay: { type: Number, default: 8 },
      daysPerWeek: { type: Number, default: 5 },
      daysPerMonth: { type: Number, default: 22 }, // Standard working days per month
    },

    // Approval settings
    approvalSettings: {
      requiresManagerApproval: { type: Boolean, default: true },
      requiresHRApproval: { type: Boolean, default: false },
      autoApproveThreshold: { type: Number, default: 0 }, // Auto-approve if changes are below this amount
    },

    // Payment settings
    paymentSettings: {
      preferredMethod: {
        type: String,
        enum: ["bank_transfer", "cash", "cheque"],
        default: "bank_transfer",
      },
      bankDetails: {
        accountNumber: { type: String },
        bankName: { type: String },
        ifscCode: { type: String },
        accountHolderName: { type: String },
      },
    },

    // Configuration status
    isActive: { type: Boolean, default: true },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date },

    // Audit fields
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    lastModifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: true,
  }
);

// Indexes
payrollConfigSchema.index({ userId: 1 });
payrollConfigSchema.index({ isActive: 1 });
payrollConfigSchema.index({ effectiveFrom: 1, effectiveTo: 1 });

// Virtual for daily salary calculation
payrollConfigSchema.virtual("dailySalary").get(function () {
  return this.baseSalary / this.workingHours.daysPerMonth;
});

// Virtual for hourly salary calculation
payrollConfigSchema.virtual("hourlySalary").get(function () {
  return (
    this.baseSalary /
    (this.workingHours.daysPerMonth * this.workingHours.hoursPerDay)
  );
});

// Pre-save middleware to calculate daily salary rate
payrollConfigSchema.pre("save", function (next) {
  this.leavePolicy.dailySalaryRate =
    this.baseSalary / this.workingHours.daysPerMonth;
  next();
});

// Method to check if configuration is currently effective
payrollConfigSchema.methods.isEffective = function (date = new Date()) {
  const checkDate = new Date(date);
  const effectiveFrom = new Date(this.effectiveFrom);
  const effectiveTo = this.effectiveTo ? new Date(this.effectiveTo) : null;

  return (
    checkDate >= effectiveFrom && (!effectiveTo || checkDate <= effectiveTo)
  );
};

module.exports = mongoose.model("PayrollConfig", payrollConfigSchema);
