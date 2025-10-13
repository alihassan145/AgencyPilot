const PayrollRecord = require("../models/PayrollRecord");
const PayrollConfig = require("../models/PayrollConfig");
const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");

class PayrollService {
  /**
   * Calculate payroll for a user for a specific month/year
   */
  async calculatePayroll(userId, month, year, manualData = {}) {
    // Get user and payroll configuration
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    const config = await PayrollConfig.findOne({ userId, isActive: true });
    if (!config) {
      throw new Error("Payroll configuration not found for user");
    }

    // Check if payroll already exists for this period
    const existingRecord = await PayrollRecord.findOne({ userId, month, year });
    if (existingRecord && existingRecord.status !== "draft") {
      throw new Error("Payroll already processed for this period");
    }

    let payrollData;

    if (config.calculationMethod === "timetracking") {
      payrollData = await this.calculateTimeTrackingPayroll(
        userId,
        month,
        year,
        config
      );
    } else {
      payrollData = await this.calculateSummaryPayroll(
        userId,
        month,
        year,
        config,
        manualData
      );
    }

    return payrollData;
  }

  /**
   * Calculate payroll using time tracking method
   */
  async calculateTimeTrackingPayroll(userId, month, year, config) {
    // Get attendance data for the month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const attendanceRecords = await Attendance.find({
      userId,
      date: { $gte: startDate, $lte: endDate },
    });

    // Get leave data for the month
    const leaveRecords = await Leave.find({
      userId,
      status: { $in: ["approved", "pending", "rejected"] },
      $or: [
        { startDate: { $gte: startDate, $lte: endDate } },
        { endDate: { $gte: startDate, $lte: endDate } },
        { startDate: { $lte: startDate }, endDate: { $gte: endDate } },
      ],
    });

    // Calculate attendance metrics
    const attendanceData = this.calculateAttendanceMetrics(
      attendanceRecords,
      config
    );
    const leaveData = this.calculateLeaveMetrics(
      leaveRecords,
      startDate,
      endDate
    );

    // Calculate earnings
    const earnings = this.calculateEarnings(attendanceData, config);

    // Calculate deductions
    const deductions = this.calculateDeductions(
      attendanceData,
      leaveData,
      config
    );

    return {
      userId,
      month,
      year,
      calculationMethod: "timetracking",
      earnings,
      deductions,
      attendanceData,
      leaveData,
      netPay: earnings.total - deductions.total,
    };
  }

  /**
   * Calculate payroll using summary method (manual entry)
   */
  async calculateSummaryPayroll(userId, month, year, config, manualData = {}) {
    // For summary method, allow manual override of values
    const earnings = {
      baseSalary: manualData.baseSalary || config.baseSalary,
      overtime: manualData.overtime || 0,
      bonuses: manualData.bonuses || 0,
      allowances:
        manualData.allowances ||
        config.allowances.transport +
          config.allowances.medical +
          config.allowances.food +
          config.allowances.housing +
          config.allowances.other,
      total: 0,
    };

    // Get basic leave data for deductions (even in summary method)
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const leaveRecords = await Leave.find({
      userId,
      status: { $in: ["approved", "pending", "rejected"] },
      $or: [
        { startDate: { $gte: startDate, $lte: endDate } },
        { endDate: { $gte: startDate, $lte: endDate } },
        { startDate: { $lte: startDate }, endDate: { $gte: endDate } },
      ],
    });

    const leaveData = this.calculateLeaveMetrics(
      leaveRecords,
      startDate,
      endDate
    );

    // Calculate deductions
    const deductions = {
      latePenalties: manualData.latePenalties || 0,
      leaveDeductions: this.calculateLeaveDeductions(leaveData, config),
      tax: 0,
      other: manualData.otherDeductions || 0,
      total: 0,
    };

    // Calculate tax based on gross earnings
    const grossEarnings =
      earnings.baseSalary +
      earnings.overtime +
      earnings.bonuses +
      earnings.allowances;
    deductions.tax = this.calculateTax(grossEarnings, config);

    // Calculate totals
    earnings.total = grossEarnings;
    deductions.total =
      deductions.latePenalties +
      deductions.leaveDeductions +
      deductions.tax +
      deductions.other;

    return {
      userId,
      month,
      year,
      calculationMethod: "summary",
      earnings,
      deductions,
      attendanceData: manualData.attendanceData || {
        totalWorkingDays: config.workingHours.daysPerMonth,
        presentDays: config.workingHours.daysPerMonth,
        absentDays: 0,
        lateMinutes: 0,
        overtimeMinutes: 0,
        halfDays: 0,
      },
      leaveData,
      netPay: earnings.total - deductions.total,
    };
  }

  /**
   * Calculate attendance metrics from attendance records
   */
  calculateAttendanceMetrics(attendanceRecords, config) {
    let totalWorkingDays = config.workingHours.daysPerMonth;
    let presentDays = 0;
    let lateMinutes = 0;
    let overtimeMinutes = 0;
    let halfDays = 0;

    attendanceRecords.forEach((record) => {
      if (record.status === "present") {
        presentDays++;

        // Calculate late minutes
        if (record.lateMinutes > config.latePenalty.graceMinutes) {
          lateMinutes += record.lateMinutes - config.latePenalty.graceMinutes;
        }

        // Calculate overtime minutes
        if (record.overtimeMinutes > 0) {
          overtimeMinutes += record.overtimeMinutes;
        }
      } else if (record.status === "half_day") {
        halfDays++;
        presentDays += 0.5;
      }
    });

    return {
      totalWorkingDays,
      presentDays,
      absentDays: totalWorkingDays - presentDays,
      lateMinutes,
      overtimeMinutes,
      halfDays,
    };
  }

  /**
   * Calculate leave metrics from leave records
   */
  calculateLeaveMetrics(leaveRecords, startDate, endDate) {
    let approvedLeaves = 0;
    let unapprovedLeaves = 0;
    let noNoticeLeaves = 0;

    leaveRecords.forEach((leave) => {
      const leaveDays = this.calculateLeaveDaysInPeriod(
        leave,
        startDate,
        endDate
      );

      if (leave.status === "approved") {
        approvedLeaves += leaveDays;
      } else if (leave.status === "rejected") {
        if (leave.isEmergency || !leave.appliedInAdvance) {
          noNoticeLeaves += leaveDays;
        } else {
          unapprovedLeaves += leaveDays;
        }
      }
    });

    return {
      approvedLeaves,
      unapprovedLeaves,
      noNoticeLeaves,
    };
  }

  /**
   * Calculate number of leave days that fall within the payroll period
   */
  calculateLeaveDaysInPeriod(leave, startDate, endDate) {
    const leaveStart = new Date(Math.max(leave.startDate, startDate));
    const leaveEnd = new Date(Math.min(leave.endDate, endDate));

    if (leaveStart > leaveEnd) return 0;

    const timeDiff = leaveEnd.getTime() - leaveStart.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
  }

  /**
   * Calculate earnings based on attendance and configuration
   */
  calculateEarnings(attendanceData, config) {
    const earnings = {
      baseSalary: 0,
      overtime: 0,
      bonuses: 0,
      allowances: 0,
      total: 0,
    };

    // Calculate base salary based on present days
    const dailySalary = config.baseSalary / config.workingHours.daysPerMonth;
    earnings.baseSalary = dailySalary * attendanceData.presentDays;

    // Calculate overtime if enabled
    if (config.overtime.enabled && attendanceData.overtimeMinutes > 0) {
      const overtimeHours = attendanceData.overtimeMinutes / 60;
      earnings.overtime = overtimeHours * config.overtime.perHour;
    }

    // Add allowances
    earnings.allowances =
      config.allowances.transport +
      config.allowances.medical +
      config.allowances.food +
      config.allowances.housing +
      config.allowances.other;

    earnings.total =
      earnings.baseSalary +
      earnings.overtime +
      earnings.bonuses +
      earnings.allowances;

    return earnings;
  }

  /**
   * Calculate deductions based on attendance, leave, and configuration
   */
  calculateDeductions(attendanceData, leaveData, config) {
    const deductions = {
      latePenalties: 0,
      leaveDeductions: 0,
      tax: 0,
      other: 0,
      total: 0,
    };

    // Calculate late penalties
    if (config.latePenalty.enabled && attendanceData.lateMinutes > 0) {
      if (config.latePenalty.perMinute > 0) {
        deductions.latePenalties =
          attendanceData.lateMinutes * config.latePenalty.perMinute;
      } else if (config.latePenalty.perHour > 0) {
        const lateHours = Math.ceil(attendanceData.lateMinutes / 60);
        deductions.latePenalties = lateHours * config.latePenalty.perHour;
      } else if (config.latePenalty.perDay > 0) {
        const lateDays = Math.ceil(
          attendanceData.lateMinutes / (config.workingHours.hoursPerDay * 60)
        );
        deductions.latePenalties = lateDays * config.latePenalty.perDay;
      }
    }

    // Calculate leave deductions
    const dailySalary = config.leavePolicy.dailySalaryRate;

    if (config.leavePolicy.unapprovedLeave === "single_deduction") {
      deductions.leaveDeductions += leaveData.unapprovedLeaves * dailySalary;
    } else if (config.leavePolicy.unapprovedLeave === "double_deduction") {
      deductions.leaveDeductions +=
        leaveData.unapprovedLeaves * dailySalary * 2;
    }

    if (config.leavePolicy.noNoticeLeave === "single_deduction") {
      deductions.leaveDeductions += leaveData.noNoticeLeaves * dailySalary;
    } else if (config.leavePolicy.noNoticeLeave === "double_deduction") {
      deductions.leaveDeductions += leaveData.noNoticeLeaves * dailySalary * 2;
    }

    // Calculate tax
    const grossSalary =
      config.baseSalary +
      (config.allowances.transport +
        config.allowances.medical +
        config.allowances.food +
        config.allowances.housing +
        config.allowances.other);
    deductions.tax = this.calculateTax(grossSalary, config);

    deductions.total =
      deductions.latePenalties +
      deductions.leaveDeductions +
      deductions.tax +
      deductions.other;

    return deductions;
  }

  /**
   * Calculate tax based on salary and configuration
   */
  calculateTax(grossSalary, config) {
    if (!config.tax.enabled || grossSalary <= config.tax.threshold) {
      return 0;
    }

    if (config.tax.amount > 0) {
      return config.tax.amount;
    } else if (config.tax.percentage > 0) {
      return (
        (grossSalary - config.tax.threshold) * (config.tax.percentage / 100)
      );
    }

    return 0;
  }

  /**
   * Calculate leave deductions based on leave data and policy
   */
  calculateLeaveDeductions(leaveData, config) {
    let totalDeductions = 0;
    const dailySalary = config.leavePolicy.dailySalaryRate;

    // Calculate deductions for unapproved leaves
    if (config.leavePolicy.unapprovedLeave === "single_deduction") {
      totalDeductions += leaveData.unapprovedLeaves * dailySalary;
    } else if (config.leavePolicy.unapprovedLeave === "double_deduction") {
      totalDeductions += leaveData.unapprovedLeaves * dailySalary * 2;
    }

    // Calculate deductions for no-notice leaves
    if (config.leavePolicy.noNoticeLeave === "single_deduction") {
      totalDeductions += leaveData.noNoticeLeaves * dailySalary;
    } else if (config.leavePolicy.noNoticeLeave === "double_deduction") {
      totalDeductions += leaveData.noNoticeLeaves * dailySalary * 2;
    }

    return totalDeductions;
  }

  /**
   * Validate payroll calculation data
   */
  validatePayrollData(payrollData, config) {
    const errors = [];

    // Validate earnings
    if (payrollData.earnings.baseSalary < 0) {
      errors.push("Base salary cannot be negative");
    }

    if (payrollData.earnings.overtime < 0) {
      errors.push("Overtime cannot be negative");
    }

    // Validate overtime limits if enabled
    if (
      config.overtime.enabled &&
      payrollData.attendanceData.overtimeMinutes > 0
    ) {
      const overtimeHours = payrollData.attendanceData.overtimeMinutes / 60;

      if (
        config.overtime.maxHoursPerMonth &&
        overtimeHours > config.overtime.maxHoursPerMonth
      ) {
        errors.push(
          `Overtime hours (${overtimeHours}) exceed monthly limit (${config.overtime.maxHoursPerMonth})`
        );
      }
    }

    // Validate deductions
    if (payrollData.deductions.total > payrollData.earnings.total) {
      errors.push("Total deductions cannot exceed total earnings");
    }

    // Validate net pay
    if (payrollData.netPay < 0) {
      errors.push("Net pay cannot be negative");
    }

    return errors;
  }

  /**
   * Create payroll processing workflow
   */
  async createPayrollWorkflow(payrollData, config) {
    const workflow = {
      requiresApproval: config.approvalSettings.requiresManagerApproval,
      autoApprove: false,
      approvalSteps: [],
    };

    // Check if auto-approval is possible
    if (config.approvalSettings.autoApproveThreshold > 0) {
      const totalAmount = payrollData.netPay;
      if (totalAmount <= config.approvalSettings.autoApproveThreshold) {
        workflow.autoApprove = true;
        workflow.requiresApproval = false;
      }
    }

    // Define approval steps
    if (workflow.requiresApproval) {
      if (config.approvalSettings.requiresManagerApproval) {
        workflow.approvalSteps.push({
          step: 1,
          role: "manager",
          required: true,
          description: "Manager approval required",
        });
      }

      if (config.approvalSettings.requiresHRApproval) {
        workflow.approvalSteps.push({
          step: 2,
          role: "admin",
          required: true,
          description: "HR/Admin approval required",
        });
      }
    }

    return workflow;
  }

  /**
   * Process and save payroll record
   */
  async processPayroll(userId, month, year, processedBy, additionalData = {}) {
    // Calculate payroll data
    const payrollData = await this.calculatePayroll(
      userId,
      month,
      year,
      additionalData.manualData
    );

    // Get configuration for validation
    const config = await PayrollConfig.findOne({ userId, isActive: true });

    // Validate payroll data
    const validationErrors = this.validatePayrollData(payrollData, config);
    if (validationErrors.length > 0) {
      throw new Error(
        `Payroll validation failed: ${validationErrors.join(", ")}`
      );
    }

    // Create workflow
    const workflow = await this.createPayrollWorkflow(payrollData, config);

    // Determine initial status
    let initialStatus = "draft";
    if (workflow.autoApprove) {
      initialStatus = "approved";
    } else if (workflow.requiresApproval) {
      initialStatus = "pending_approval";
    }

    // Merge with any additional data provided
    const recordData = {
      ...payrollData,
      ...additionalData,
      processedBy,
      processedAt: new Date(),
      status: initialStatus,
    };

    // Create or update payroll record
    const record = await PayrollRecord.findOneAndUpdate(
      { userId, month, year },
      recordData,
      { new: true, upsert: true, runValidators: true }
    ).populate("userId", "name email role department");

    return record;
  }

  /**
   * Get payroll summary and analytics
   */
  async getPayrollSummary(filters = {}) {
    const { month, year, department, userRole, userId } = filters;

    let matchStage = { isActive: true };

    // Apply date filters
    if (month) matchStage.month = month;
    if (year) matchStage.year = year;

    // Apply role-based filtering
    if (userRole === "manager") {
      const teamMembers = await User.find({
        reportingManagers: userId,
        isActive: true,
      }).select("_id");

      const teamIds = teamMembers.map((member) => member._id);
      teamIds.push(userId);

      matchStage.userId = { $in: teamIds };
    }

    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalGrossPay: { $sum: "$earnings.total" },
          totalDeductions: { $sum: "$deductions.total" },
          totalNetPay: { $sum: "$netPay" },
          averageGrossPay: { $avg: "$earnings.total" },
          averageNetPay: { $avg: "$netPay" },
          statusBreakdown: {
            $push: {
              status: "$status",
              count: 1,
            },
          },
        },
      },
    ];

    const [summary] = await PayrollRecord.aggregate(pipeline);

    // Get status breakdown
    const statusCounts = {};
    if (summary && summary.statusBreakdown) {
      summary.statusBreakdown.forEach((item) => {
        statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
      });
    }

    return {
      summary: summary || {
        totalRecords: 0,
        totalGrossPay: 0,
        totalDeductions: 0,
        totalNetPay: 0,
        averageGrossPay: 0,
        averageNetPay: 0,
      },
      statusBreakdown: statusCounts,
    };
  }

  /**
   * Export payroll data in specified format
   */
  async exportPayrollData(filters = {}, format = "csv") {
    // Build query based on filters
    let query = { isActive: true };

    if (filters.month) query.month = parseInt(filters.month);
    if (filters.year) query.year = parseInt(filters.year);
    if (filters.status) query.status = filters.status;
    if (filters.userId) query.userId = filters.userId;

    const records = await PayrollRecord.find(query)
      .populate("userId", "name email role department")
      .sort({ year: -1, month: -1, createdAt: -1 });

    if (format === "csv") {
      return this.generateCSV(records);
    } else {
      return JSON.stringify(records, null, 2);
    }
  }

  /**
   * Generate CSV format for payroll export
   */
  generateCSV(records) {
    const headers = [
      "Employee Name",
      "Email",
      "Department",
      "Month",
      "Year",
      "Base Salary",
      "Overtime",
      "Bonuses",
      "Allowances",
      "Gross Pay",
      "Late Penalties",
      "Leave Deductions",
      "Tax",
      "Total Deductions",
      "Net Pay",
      "Status",
    ];

    const rows = records.map((record) => [
      record.userId.name,
      record.userId.email,
      record.userId.department || "",
      record.month,
      record.year,
      record.earnings.baseSalary,
      record.earnings.overtime,
      record.earnings.bonuses,
      record.earnings.allowances,
      record.earnings.total,
      record.deductions.latePenalties,
      record.deductions.leaveDeductions,
      record.deductions.tax,
      record.deductions.total,
      record.netPay,
      record.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((field) => `"${field}"`).join(","))
      .join("\n");

    return csvContent;
  }

  /**
   * Get payroll analytics and insights for a specific user
   */
  async getPayrollAnalytics(userId, months = 6) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const records = await PayrollRecord.find({
      userId,
      createdAt: { $gte: startDate, $lte: endDate },
      isActive: true,
    }).sort({ year: 1, month: 1 });

    if (records.length === 0) {
      return {
        summary: {
          totalRecords: 0,
          averageNetPay: 0,
          totalEarnings: 0,
          totalDeductions: 0,
        },
        trends: [],
        breakdown: {
          earnings: {},
          deductions: {},
        },
      };
    }

    // Calculate summary statistics
    const totalNetPay = records.reduce((sum, record) => sum + record.netPay, 0);
    const totalEarnings = records.reduce(
      (sum, record) => sum + record.earnings.total,
      0
    );
    const totalDeductions = records.reduce(
      (sum, record) => sum + record.deductions.total,
      0
    );

    // Calculate trends (month-over-month data)
    const trends = records.map((record) => ({
      period: `${record.year}-${String(record.month).padStart(2, "0")}`,
      month: record.month,
      year: record.year,
      netPay: record.netPay,
      grossPay: record.earnings.total,
      deductions: record.deductions.total,
      attendancePercentage:
        record.attendanceData.totalWorkingDays > 0
          ? (record.attendanceData.presentDays /
              record.attendanceData.totalWorkingDays) *
            100
          : 0,
    }));

    // Calculate earnings breakdown averages
    const earningsBreakdown = {
      baseSalary:
        records.reduce((sum, r) => sum + r.earnings.baseSalary, 0) /
        records.length,
      overtime:
        records.reduce((sum, r) => sum + r.earnings.overtime, 0) /
        records.length,
      bonuses:
        records.reduce((sum, r) => sum + r.earnings.bonuses, 0) /
        records.length,
      allowances:
        records.reduce((sum, r) => sum + r.earnings.allowances, 0) /
        records.length,
    };

    // Calculate deductions breakdown averages
    const deductionsBreakdown = {
      latePenalties:
        records.reduce((sum, r) => sum + r.deductions.latePenalties, 0) /
        records.length,
      leaveDeductions:
        records.reduce((sum, r) => sum + r.deductions.leaveDeductions, 0) /
        records.length,
      tax:
        records.reduce((sum, r) => sum + r.deductions.tax, 0) / records.length,
      other:
        records.reduce((sum, r) => sum + r.deductions.other, 0) /
        records.length,
    };

    return {
      summary: {
        totalRecords: records.length,
        averageNetPay: totalNetPay / records.length,
        totalEarnings,
        totalDeductions,
        period: {
          from: startDate,
          to: endDate,
          months,
        },
      },
      trends,
      breakdown: {
        earnings: earningsBreakdown,
        deductions: deductionsBreakdown,
      },
    };
  }

  /**
   * Export personal payroll data for employees
   */
  async exportPersonalPayrollData(
    userId,
    months = 12,
    format = "csv",
    filters = {}
  ) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    let query = {
      userId,
      createdAt: { $gte: startDate, $lte: endDate },
      isActive: true,
    };

    // Apply additional filters
    if (filters.month) query.month = parseInt(filters.month);
    if (filters.year) query.year = parseInt(filters.year);

    const records = await PayrollRecord.find(query)
      .populate("userId", "name email role department")
      .sort({ year: -1, month: -1 });

    if (format === "csv") {
      return this.generatePersonalCSV(records);
    } else {
      return JSON.stringify(records, null, 2);
    }
  }

  /**
   * Get payroll summary for employee dashboard
   */
  async getEmployeePayrollSummary(userId) {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    // Get current month payroll
    const currentPayroll = await PayrollRecord.findOne({
      userId,
      month: currentMonth,
      year: currentYear,
      isActive: true,
    });

    // Get last 6 months for trends
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const recentRecords = await PayrollRecord.find({
      userId,
      createdAt: { $gte: sixMonthsAgo },
      isActive: true,
    }).sort({ year: 1, month: 1 });

    // Calculate summary statistics
    const totalRecords = recentRecords.length;
    const totalEarnings = recentRecords.reduce(
      (sum, record) => sum + record.earnings.total,
      0
    );
    const totalDeductions = recentRecords.reduce(
      (sum, record) => sum + record.deductions.total,
      0
    );
    const averageNetPay =
      totalRecords > 0
        ? recentRecords.reduce((sum, record) => sum + record.netPay, 0) /
          totalRecords
        : 0;

    // Get highest and lowest pay months
    const netPays = recentRecords.map((r) => r.netPay);
    const highestPay = Math.max(...netPays);
    const lowestPay = Math.min(...netPays);

    return {
      currentPayroll,
      summary: {
        totalRecords,
        totalEarnings,
        totalDeductions,
        averageNetPay,
        highestPay: totalRecords > 0 ? highestPay : 0,
        lowestPay: totalRecords > 0 ? lowestPay : 0,
      },
      recentTrends: recentRecords.map((record) => ({
        period: `${record.year}-${String(record.month).padStart(2, "0")}`,
        month: record.month,
        year: record.year,
        netPay: record.netPay,
        grossPay: record.earnings.total,
        deductions: record.deductions.total,
      })),
    };
  }

  /**
   * Generate CSV format for personal payroll export
   */
  generatePersonalCSV(records) {
    const headers = [
      "Period",
      "Month",
      "Year",
      "Base Salary",
      "Overtime",
      "Bonuses",
      "Allowances",
      "Gross Pay",
      "Late Penalties",
      "Leave Deductions",
      "Tax",
      "Other Deductions",
      "Total Deductions",
      "Net Pay",
      "Working Days",
      "Present Days",
      "Absent Days",
      "Late Minutes",
      "Status",
      "Processed Date",
    ];

    const rows = records.map((record) => [
      record.period,
      record.month,
      record.year,
      record.earnings.baseSalary,
      record.earnings.overtime,
      record.earnings.bonuses,
      record.earnings.allowances,
      record.earnings.total,
      record.deductions.latePenalties,
      record.deductions.leaveDeductions,
      record.deductions.tax,
      record.deductions.other,
      record.deductions.total,
      record.netPay,
      record.attendanceData.totalWorkingDays,
      record.attendanceData.presentDays,
      record.attendanceData.absentDays,
      record.attendanceData.lateMinutes,
      record.status,
      record.processedAt ? record.processedAt.toISOString().split("T")[0] : "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((field) => `"${field}"`).join(","))
      .join("\n");

    return csvContent;
  }
}

module.exports = new PayrollService();
