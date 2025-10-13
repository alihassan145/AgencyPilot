const PayrollRecord = require("../models/PayrollRecord");
const PayrollConfig = require("../models/PayrollConfig");
const User = require("../models/User");
const PayrollService = require("../services/payroll.service");
const { asyncHandler } = require("../utils/asyncHandler");

class PayrollController {
  // Get payroll configuration for a user
  getPayrollConfig = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    // Check permissions - only admin, manager, or the user themselves can view config
    if (
      req.user.role !== "admin" &&
      req.user.role !== "manager" &&
      req.user.id !== userId
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    const config = await PayrollConfig.findOne({
      userId,
      isActive: true,
    }).populate("userId", "name email role department");

    if (!config) {
      return res.status(404).json({ error: "Payroll configuration not found" });
    }

    res.json(config);
  });

  // Create or update payroll configuration
  createOrUpdatePayrollConfig = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    // Only admin and manager can create/update payroll config
    if (req.user.role !== "admin" && req.user.role !== "manager") {
      return res.status(403).json({ error: "Access denied" });
    }

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const configData = {
      ...req.body,
      userId,
      lastModifiedBy: req.user.id,
    };

    // If creating new config, set createdBy
    if (!req.body._id) {
      configData.createdBy = req.user.id;
    }

    const config = await PayrollConfig.findOneAndUpdate(
      { userId },
      configData,
      { new: true, upsert: true, runValidators: true }
    ).populate("userId", "name email role department");

    res.json({
      message: "Payroll configuration saved successfully",
      config,
    });
  });

  // Calculate payroll for a specific period
  calculatePayroll = asyncHandler(async (req, res) => {
    const { userId, month, year } = req.params;
    const manualData = req.body || {}; // Accept manual data for summary method

    // Check permissions
    if (
      req.user.role !== "admin" &&
      req.user.role !== "manager" &&
      req.user.id !== userId
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    try {
      const payrollData = await PayrollService.calculatePayroll(
        userId,
        parseInt(month),
        parseInt(year),
        manualData
      );
      res.json(payrollData);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Process and save payroll record
  processPayroll = asyncHandler(async (req, res) => {
    const { userId, month, year } = req.params;

    // Only admin and manager can process payroll
    if (req.user.role !== "admin" && req.user.role !== "manager") {
      return res.status(403).json({ error: "Access denied" });
    }

    try {
      const payrollRecord = await PayrollService.processPayroll(
        userId,
        parseInt(month),
        parseInt(year),
        req.user.id,
        req.body
      );

      res.json({
        message: "Payroll processed successfully",
        payrollRecord,
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get payroll records with filtering
  getPayrollRecords = asyncHandler(async (req, res) => {
    const {
      userId,
      month,
      year,
      status,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    // Build filter based on user permissions
    let filter = { isActive: true };

    if (req.user.role === "employee") {
      // Employees can only see their own records
      filter.userId = req.user.id;
    } else if (req.user.role === "manager") {
      // Managers can see their team's records
      const teamMembers = await User.find({
        reportingManagers: req.user.id,
        isActive: true,
      }).select("_id");

      const teamIds = teamMembers.map((member) => member._id);
      teamIds.push(req.user.id); // Include manager's own records

      filter.userId = { $in: teamIds };
    }
    // Admin can see all records (no additional filter)

    // Apply additional filters
    if (userId && (req.user.role === "admin" || req.user.role === "manager")) {
      filter.userId = userId;
    }
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);
    if (status) filter.status = status;

    const skip = (page - 1) * limit;
    const sort = { [sortBy]: sortOrder === "desc" ? -1 : 1 };

    const [records, total] = await Promise.all([
      PayrollRecord.find(filter)
        .populate("userId", "name email role department")
        .populate("processedBy", "name email")
        .populate("approvalWorkflow.approvedBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      PayrollRecord.countDocuments(filter),
    ]);

    res.json({
      records,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total,
        limit: parseInt(limit),
      },
    });
  });

  // Get single payroll record
  getPayrollRecord = asyncHandler(async (req, res) => {
    const { recordId } = req.params;

    const record = await PayrollRecord.findById(recordId)
      .populate("userId", "name email role department")
      .populate("processedBy", "name email")
      .populate("approvalWorkflow.approvedBy", "name email");

    if (!record) {
      return res.status(404).json({ error: "Payroll record not found" });
    }

    // Check permissions
    if (
      req.user.role === "employee" &&
      record.userId._id.toString() !== req.user.id
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (req.user.role === "manager") {
      const user = await User.findById(record.userId._id);
      if (
        !user.reportingManagers.includes(req.user.id) &&
        record.userId._id.toString() !== req.user.id
      ) {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    res.json(record);
  });

  // Approve or reject payroll record
  approvePayroll = asyncHandler(async (req, res) => {
    const { recordId } = req.params;
    const { status, comments } = req.body;

    // Only admin and manager can approve payroll
    if (req.user.role !== "admin" && req.user.role !== "manager") {
      return res.status(403).json({ error: "Access denied" });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res
        .status(400)
        .json({ error: "Invalid status. Must be approved or rejected" });
    }

    const record = await PayrollRecord.findById(recordId);
    if (!record) {
      return res.status(404).json({ error: "Payroll record not found" });
    }

    if (record.status !== "pending_approval") {
      return res.status(400).json({ error: "Record is not pending approval" });
    }

    // Add approval to workflow
    record.approvalWorkflow.push({
      approvedBy: req.user.id,
      approvedAt: new Date(),
      status,
      comments,
    });

    record.status = status;

    await record.save();

    res.json({
      message: `Payroll ${status} successfully`,
      record,
    });
  });

  // Get payroll summary/analytics
  getPayrollSummary = asyncHandler(async (req, res) => {
    const { month, year, department } = req.query;

    // Only admin and manager can view summary
    if (req.user.role !== "admin" && req.user.role !== "manager") {
      return res.status(403).json({ error: "Access denied" });
    }

    try {
      const summary = await PayrollService.getPayrollSummary({
        month: month ? parseInt(month) : undefined,
        year: year ? parseInt(year) : undefined,
        department,
        userRole: req.user.role,
        userId: req.user.id,
      });

      res.json(summary);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Export payroll data
  exportPayroll = asyncHandler(async (req, res) => {
    const { format = "csv", ...filters } = req.query;

    // Only admin and manager can export
    if (req.user.role !== "admin" && req.user.role !== "manager") {
      return res.status(403).json({ error: "Access denied" });
    }

    try {
      const exportData = await PayrollService.exportPayrollData(
        filters,
        format
      );

      res.setHeader(
        "Content-Type",
        format === "csv" ? "text/csv" : "application/json"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=payroll-export.${format}`
      );
      res.send(exportData);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get personal payroll details for employees (Requirements 15.4, 15.5)
  getMyPayrollDetails = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { month, year, page = 1, limit = 10 } = req.query;

    try {
      // Get payroll records for the current user
      let filter = { userId, isActive: true };

      if (month) filter.month = parseInt(month);
      if (year) filter.year = parseInt(year);

      const skip = (page - 1) * limit;
      const sort = { year: -1, month: -1, createdAt: -1 };

      const [records, total] = await Promise.all([
        PayrollRecord.find(filter)
          .populate("userId", "name email")
          .populate("processedBy", "name email")
          .sort(sort)
          .skip(skip)
          .limit(parseInt(limit)),
        PayrollRecord.countDocuments(filter),
      ]);

      // Get current month payroll if no specific month requested
      let currentPayroll = null;
      if (!month && !year) {
        const currentDate = new Date();
        currentPayroll = await PayrollRecord.findOne({
          userId,
          month: currentDate.getMonth() + 1,
          year: currentDate.getFullYear(),
          isActive: true,
        }).populate("userId", "name email");
      }

      res.json({
        currentPayroll,
        records,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit),
        },
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get detailed payroll breakdown for a specific record
  getPayrollBreakdown = asyncHandler(async (req, res) => {
    const { recordId } = req.params;

    const record = await PayrollRecord.findById(recordId)
      .populate("userId", "name email role department")
      .populate("processedBy", "name email");

    if (!record) {
      return res.status(404).json({ error: "Payroll record not found" });
    }

    // Check permissions - employees can only view their own records
    if (
      req.user.role === "employee" &&
      record.userId._id.toString() !== req.user.id
    ) {
      return res.status(403).json({ error: "Access denied" });
    }

    if (req.user.role === "manager") {
      const user = await User.findById(record.userId._id);
      if (
        !user.reportingManagers.includes(req.user.id) &&
        record.userId._id.toString() !== req.user.id
      ) {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    // Create detailed breakdown
    const breakdown = {
      employee: {
        name: record.userId.name,
        email: record.userId.email,
        role: record.userId.role,
        department: record.userId.department,
      },
      period: {
        month: record.month,
        year: record.year,
        periodDisplay: record.period,
      },
      earnings: {
        baseSalary: record.earnings.baseSalary,
        overtime: record.earnings.overtime,
        bonuses: record.earnings.bonuses,
        allowances: record.earnings.allowances,
        total: record.earnings.total,
      },
      deductions: {
        latePenalties: record.deductions.latePenalties,
        leaveDeductions: record.deductions.leaveDeductions,
        tax: record.deductions.tax,
        other: record.deductions.other,
        total: record.deductions.total,
      },
      netPay: record.netPay,
      attendanceData: record.attendanceData,
      leaveData: record.leaveData,
      status: record.status,
      processedAt: record.processedAt,
      processedBy: record.processedBy,
    };

    res.json(breakdown);
  });

  // Get payroll analytics and insights
  getPayrollAnalytics = asyncHandler(async (req, res) => {
    const { userId, months = 6 } = req.query;

    // Determine which user's analytics to show
    let targetUserId = userId;

    // Employees can only view their own analytics
    if (req.user.role === "employee") {
      targetUserId = req.user.id;
    }

    // Managers can view team analytics
    if (req.user.role === "manager" && userId) {
      const user = await User.findById(userId);
      if (!user.reportingManagers.includes(req.user.id)) {
        return res.status(403).json({ error: "Access denied" });
      }
    }

    try {
      const analytics = await PayrollService.getPayrollAnalytics(
        targetUserId || req.user.id,
        parseInt(months)
      );
      res.json(analytics);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Export personal payroll history for employees
  exportMyPayroll = asyncHandler(async (req, res) => {
    const { format = "csv", months = 12, ...filters } = req.query;
    const userId = req.user.id;

    try {
      const exportData = await PayrollService.exportPersonalPayrollData(
        userId,
        parseInt(months),
        format,
        filters
      );

      res.setHeader(
        "Content-Type",
        format === "csv" ? "text/csv" : "application/json"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=my-payroll-history.${format}`
      );
      res.send(exportData);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  // Get employee payroll summary for dashboard
  getEmployeePayrollSummary = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    try {
      const summary = await PayrollService.getEmployeePayrollSummary(userId);
      res.json(summary);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });
}

module.exports = new PayrollController();
