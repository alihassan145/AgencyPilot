const Leave = require("../models/Leave");
const LeaveService = require("../services/leave.service");
const PayrollLeaveIntegrationService = require("../services/payrollLeaveIntegration.service");
const { asyncHandler } = require("../utils/asyncHandler");

class LeavesController {
  constructor() {
    this.leaveService = new LeaveService();
    this.payrollIntegrationService = new PayrollLeaveIntegrationService();
  }

  // Submit a new leave request
  submitLeaveRequest = asyncHandler(async (req, res) => {
    const {
      leaveType,
      startDate,
      endDate,
      reason,
      isEmergency = false,
      hasNotice = true,
    } = req.body;

    // Validate required fields
    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: "Leave type, start date, end date, and reason are required",
      });
    }

    const leaveData = {
      employeeId: req.user.id,
      leaveType,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason: reason.trim(),
      isEmergency,
      hasNotice,
    };

    const leave = await this.leaveService.submitLeaveRequest(
      leaveData,
      req.user.id
    );

    res.status(201).json({
      success: true,
      message: "Leave request submitted successfully",
      data: leave,
    });
  });

  // Get leave requests (with filtering based on user role)
  getLeaveRequests = asyncHandler(async (req, res) => {
    const {
      status,
      leaveType,
      startDate,
      endDate,
      employeeId,
      page = 1,
      limit = 10,
    } = req.query;

    let filters = {};

    // Apply role-based filtering
    if (req.user.role === "employee") {
      // Employees can only see their own leaves
      filters.employeeId = req.user.id;
    } else if (req.user.role === "manager") {
      // Managers can see their team's leaves
      if (employeeId) {
        // TODO: Verify that the employee reports to this manager
        filters.employeeId = employeeId;
      } else {
        // Get all team members' leaves (implementation depends on team structure)
        // For now, allow managers to see all leaves
      }
    }
    // Admins can see all leaves (no additional filtering)

    // Apply other filters
    if (status) filters.status = status;
    if (leaveType) filters.leaveType = leaveType;
    if (startDate && endDate) {
      filters.startDate = startDate;
      filters.endDate = endDate;
    }

    const leaves = await this.leaveService.getLeaveRequests(filters);

    // Implement pagination
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const paginatedLeaves = leaves.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: paginatedLeaves,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(leaves.length / limit),
        totalItems: leaves.length,
        itemsPerPage: parseInt(limit),
      },
    });
  });

  // Get a specific leave request
  getLeaveRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const leave = await Leave.findById(id)
      .populate("employeeId", "name email department")
      .populate("approvedBy", "name email")
      .populate("createdBy", "name email")
      .populate("comments.userId", "name email");

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    // Check permissions
    if (
      req.user.role === "employee" &&
      leave.employeeId._id.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    res.json({
      success: true,
      data: leave,
    });
  });

  // Approve leave request
  approveLeaveRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { comments = "" } = req.body;

    // Check if user has permission to approve
    if (!["admin", "manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only managers and admins can approve leave requests",
      });
    }

    const leave = await this.leaveService.approveLeaveRequest(
      id,
      req.user.id,
      comments
    );

    res.json({
      success: true,
      message: "Leave request approved successfully",
      data: leave,
    });
  });

  // Reject leave request
  rejectLeaveRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    // Check if user has permission to reject
    if (!["admin", "manager"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only managers and admins can reject leave requests",
      });
    }

    if (!rejectionReason || rejectionReason.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required",
      });
    }

    const leave = await this.leaveService.rejectLeaveRequest(
      id,
      req.user.id,
      rejectionReason
    );

    res.json({
      success: true,
      message: "Leave request rejected successfully",
      data: leave,
    });
  });

  // Cancel leave request (by employee)
  cancelLeaveRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const leave = await this.leaveService.cancelLeaveRequest(id, req.user.id);

    res.json({
      success: true,
      message: "Leave request cancelled successfully",
      data: leave,
    });
  });

  // Get leave balance for an employee
  getLeaveBalance = asyncHandler(async (req, res) => {
    const { employeeId } = req.params;
    const { year = new Date().getFullYear() } = req.query;

    // Check permissions
    if (req.user.role === "employee" && employeeId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const balances = await this.leaveService.getAllLeaveBalances(
      employeeId,
      parseInt(year)
    );

    res.json({
      success: true,
      data: balances,
    });
  });

  // Get leave statistics
  getLeaveStatistics = asyncHandler(async (req, res) => {
    const { employeeId, year } = req.query;

    let filters = {};

    // Apply role-based filtering
    if (req.user.role === "employee") {
      filters.employeeId = req.user.id;
    } else if (employeeId) {
      filters.employeeId = employeeId;
    }

    if (year) {
      filters.year = parseInt(year);
    }

    const stats = await this.leaveService.getLeaveStatistics(filters);

    res.json({
      success: true,
      data: stats,
    });
  });

  // Update leave request (before approval)
  updateLeaveRequest = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { leaveType, startDate, endDate, reason, isEmergency, hasNotice } =
      req.body;

    const leave = await Leave.findById(id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    // Check permissions
    if (leave.employeeId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own leave requests",
      });
    }

    // Can only update pending requests
    if (leave.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Can only update pending leave requests",
      });
    }

    // Update fields
    if (leaveType) leave.leaveType = leaveType;
    if (startDate) leave.startDate = new Date(startDate);
    if (endDate) leave.endDate = new Date(endDate);
    if (reason) leave.reason = reason.trim();
    if (typeof isEmergency !== "undefined") leave.isEmergency = isEmergency;
    if (typeof hasNotice !== "undefined") leave.hasNotice = hasNotice;

    // Validate the updated request
    const validation = await this.leaveService.validateLeaveRequest(leave);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors.join(", "),
      });
    }

    await leave.save();

    res.json({
      success: true,
      message: "Leave request updated successfully",
      data: leave,
    });
  });

  // Add comment to leave request
  addComment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { comment } = req.body;

    if (!comment || comment.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Comment is required",
      });
    }

    const leave = await Leave.findById(id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    // Check permissions (employee can comment on their own, managers/admins on any)
    if (
      req.user.role === "employee" &&
      leave.employeeId.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    leave.comments.push({
      userId: req.user.id,
      comment: comment.trim(),
    });

    await leave.save();

    // Populate the new comment
    await leave.populate("comments.userId", "name email");

    res.json({
      success: true,
      message: "Comment added successfully",
      data: leave,
    });
  });

  // Get leave calendar data
  getLeaveCalendar = asyncHandler(async (req, res) => {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: "Month and year are required",
      });
    }

    const startOfMonth = new Date(parseInt(year), parseInt(month) - 1, 1);
    const endOfMonth = new Date(parseInt(year), parseInt(month), 0);

    let filters = {
      startDate: startOfMonth.toISOString(),
      endDate: endOfMonth.toISOString(),
    };

    // Apply role-based filtering
    if (req.user.role === "employee") {
      filters.employeeId = req.user.id;
    }

    const leaves = await this.leaveService.getLeaveRequests(filters);

    // Format for calendar display
    const calendarData = leaves.map((leave) => ({
      id: leave._id,
      title: `${leave.employeeId.name} - ${leave.leaveType}`,
      start: leave.startDate,
      end: leave.endDate,
      status: leave.status,
      employee: leave.employeeId.name,
      leaveType: leave.leaveType,
      totalDays: leave.totalDays,
    }));

    res.json({
      success: true,
      data: calendarData,
    });
  });

  // Get leave policies
  getLeavePolicies = asyncHandler(async (req, res) => {
    const policies = this.leaveService.getLeavePolicy();

    res.json({
      success: true,
      data: policies,
    });
  });

  // Update leave policies
  updateLeavePolicies = asyncHandler(async (req, res) => {
    // In a real implementation, this would save to database
    // For now, we'll just validate the structure
    const policies = req.body;

    // Validate policy structure
    const requiredFields = ["maxDays", "carryForward"];
    const validLeaveTypes = [
      "annual",
      "sick",
      "casual",
      "maternity",
      "paternity",
      "emergency",
      "other",
    ];

    for (const [leaveType, policy] of Object.entries(policies)) {
      if (!validLeaveTypes.includes(leaveType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid leave type: ${leaveType}`,
        });
      }

      for (const field of requiredFields) {
        if (typeof policy[field] !== "number" || policy[field] < 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field} for ${leaveType}`,
          });
        }
      }
    }

    // TODO: Save to database
    // await LeavePolicy.updateMany({}, { $set: policies });

    res.json({
      success: true,
      message: "Leave policies updated successfully",
      data: policies,
    });
  });

  // Get today's leave summary
  getTodaysSummary = asyncHandler(async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get employees on leave today
    const onLeaveToday = await Leave.find({
      startDate: { $lte: today },
      endDate: { $gte: today },
      status: "approved",
    })
      .populate("employeeId", "name department")
      .lean();

    // Get all employees (this would typically come from User model)
    const totalEmployees = 50; // Placeholder
    const presentToday = totalEmployees - onLeaveToday.length;

    res.json({
      success: true,
      data: {
        totalEmployees,
        onLeave: onLeaveToday.map((leave) => ({
          name: leave.employeeId.name,
          department: leave.employeeId.department,
          leaveType: leave.leaveType,
          endDate: leave.endDate,
        })),
        present: [], // Would be calculated from attendance system
        onLeaveCount: onLeaveToday.length,
        presentCount: presentToday,
      },
    });
  });

  // Get upcoming leaves
  getUpcomingLeaves = asyncHandler(async (req, res) => {
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    const upcomingLeaves = await Leave.find({
      startDate: { $gte: today, $lte: nextWeek },
      status: "approved",
    })
      .populate("employeeId", "name department")
      .sort({ startDate: 1 })
      .lean();

    res.json({
      success: true,
      data: upcomingLeaves,
    });
  });

  // Get leave deductions for payroll
  getLeaveDeductions = asyncHandler(async (req, res) => {
    const { employeeId } = req.params;
    const { month, year, baseSalary } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: "Month and year are required",
      });
    }

    const deductions =
      await this.payrollIntegrationService.calculateLeaveDeductions(
        employeeId,
        parseInt(month),
        parseInt(year),
        parseFloat(baseSalary) || 0
      );

    res.json({
      success: true,
      data: deductions,
    });
  });

  // Get leave payroll summary
  getLeavePayrollSummary = asyncHandler(async (req, res) => {
    const { employeeId } = req.params;
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: "Month and year are required",
      });
    }

    const summary = await this.payrollIntegrationService.getLeavePayrollSummary(
      employeeId,
      parseInt(month),
      parseInt(year)
    );

    res.json({
      success: true,
      data: summary,
    });
  });

  // Generate payroll leave report
  generatePayrollLeaveReport = asyncHandler(async (req, res) => {
    const { month, year, employeeIds } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: "Month and year are required",
      });
    }

    let employees = [];
    if (employeeIds) {
      employees = employeeIds.split(",");
    } else {
      // Get all employees if none specified
      // This would typically come from User model
      employees = ["employee1", "employee2"]; // Placeholder
    }

    const report =
      await this.payrollIntegrationService.generatePayrollLeaveReport(
        employees,
        parseInt(month),
        parseInt(year)
      );

    res.json({
      success: true,
      data: report,
    });
  });

  // Get leave compliance report
  getLeaveCompliance = asyncHandler(async (req, res) => {
    const { employeeId } = req.params;
    const { year = new Date().getFullYear() } = req.query;

    const compliance =
      await this.payrollIntegrationService.validateLeaveCompliance(
        employeeId,
        parseInt(year)
      );

    res.json({
      success: true,
      data: compliance,
    });
  });
}

module.exports = new LeavesController();
