const Leave = require("../models/Leave");
const User = require("../models/User");
const { AuditService } = require("./audit.service");

class LeaveService {
  constructor() {
    this.auditService = new AuditService();
  }

  // Leave policy configuration (can be moved to database later)
  getLeavePolicy() {
    return {
      annual: { maxDays: 21, carryForward: 5 },
      sick: { maxDays: 10, carryForward: 0 },
      casual: { maxDays: 12, carryForward: 0 },
      maternity: { maxDays: 90, carryForward: 0 },
      paternity: { maxDays: 15, carryForward: 0 },
      emergency: { maxDays: 3, carryForward: 0 },
      other: { maxDays: 5, carryForward: 0 },
    };
  }

  // Calculate leave balance for an employee
  async calculateLeaveBalance(
    employeeId,
    leaveType,
    year = new Date().getFullYear()
  ) {
    try {
      const policy = this.getLeavePolicy();
      const maxAllowed = policy[leaveType]?.maxDays || 0;

      const usedDays = await Leave.getLeaveBalance(employeeId, leaveType, year);
      const remaining = Math.max(0, maxAllowed - usedDays);

      return {
        leaveType,
        maxAllowed,
        used: usedDays,
        remaining,
        year,
      };
    } catch (error) {
      throw new Error(`Error calculating leave balance: ${error.message}`);
    }
  }

  // Get all leave balances for an employee
  async getAllLeaveBalances(employeeId, year = new Date().getFullYear()) {
    try {
      const policy = this.getLeavePolicy();
      const balances = {};

      for (const leaveType of Object.keys(policy)) {
        balances[leaveType] = await this.calculateLeaveBalance(
          employeeId,
          leaveType,
          year
        );
      }

      return balances;
    } catch (error) {
      throw new Error(`Error getting leave balances: ${error.message}`);
    }
  }

  // Validate leave request
  async validateLeaveRequest(leaveData) {
    const errors = [];

    // Check if start date is before end date
    if (new Date(leaveData.startDate) > new Date(leaveData.endDate)) {
      errors.push("Start date must be before end date");
    }

    // Check if dates are in the future (except for emergency leaves)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!leaveData.isEmergency && new Date(leaveData.startDate) < today) {
      errors.push(
        "Leave start date must be in the future for non-emergency leaves"
      );
    }

    // Check for overlapping leaves
    const overlap = await Leave.checkOverlap(
      leaveData.employeeId,
      new Date(leaveData.startDate),
      new Date(leaveData.endDate),
      leaveData._id
    );

    if (overlap) {
      errors.push("Leave dates overlap with existing leave request");
    }

    // Check leave balance
    const balance = await this.calculateLeaveBalance(
      leaveData.employeeId,
      leaveData.leaveType,
      new Date(leaveData.startDate).getFullYear()
    );

    if (balance.remaining < leaveData.totalDays) {
      errors.push(
        `Insufficient leave balance. Available: ${balance.remaining} days`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Submit leave request
  async submitLeaveRequest(leaveData, submittedBy) {
    try {
      // Validate the request
      const validation = await this.validateLeaveRequest(leaveData);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(", "));
      }

      // Create leave request
      const leave = new Leave({
        ...leaveData,
        createdBy: submittedBy,
        appliedDate: new Date(),
      });

      await leave.save();

      // Log audit trail
      await this.auditService.logLeaveAction(
        "leave_request_submitted",
        submittedBy,
        leave._id,
        { leaveType: leave.leaveType, totalDays: leave.totalDays }
      );

      return leave;
    } catch (error) {
      throw new Error(`Error submitting leave request: ${error.message}`);
    }
  }

  // Approve leave request
  async approveLeaveRequest(leaveId, approvedBy, comments = "") {
    try {
      const leave = await Leave.findById(leaveId);
      if (!leave) {
        throw new Error("Leave request not found");
      }

      if (leave.status !== "pending") {
        throw new Error("Leave request is not in pending status");
      }

      leave.status = "approved";
      leave.approvedBy = approvedBy;
      leave.approvalDate = new Date();

      if (comments) {
        leave.comments.push({
          userId: approvedBy,
          comment: comments,
        });
      }

      await leave.save();

      // Log audit trail
      await this.auditService.logLeaveAction(
        "leave_request_approved",
        approvedBy,
        leave._id,
        { employeeId: leave.employeeId, totalDays: leave.totalDays }
      );

      return leave;
    } catch (error) {
      throw new Error(`Error approving leave request: ${error.message}`);
    }
  }

  // Reject leave request
  async rejectLeaveRequest(leaveId, rejectedBy, rejectionReason) {
    try {
      if (!rejectionReason || rejectionReason.trim() === "") {
        throw new Error("Rejection reason is required");
      }

      const leave = await Leave.findById(leaveId);
      if (!leave) {
        throw new Error("Leave request not found");
      }

      if (leave.status !== "pending") {
        throw new Error("Leave request is not in pending status");
      }

      leave.status = "rejected";
      leave.approvedBy = rejectedBy;
      leave.rejectionReason = rejectionReason;
      leave.approvalDate = new Date();

      leave.comments.push({
        userId: rejectedBy,
        comment: `Rejected: ${rejectionReason}`,
      });

      await leave.save();

      // Log audit trail
      await this.auditService.logLeaveAction(
        "leave_request_rejected",
        rejectedBy,
        leave._id,
        { employeeId: leave.employeeId, reason: rejectionReason }
      );

      return leave;
    } catch (error) {
      throw new Error(`Error rejecting leave request: ${error.message}`);
    }
  }

  // Cancel leave request (by employee)
  async cancelLeaveRequest(leaveId, cancelledBy) {
    try {
      const leave = await Leave.findById(leaveId);
      if (!leave) {
        throw new Error("Leave request not found");
      }

      if (leave.employeeId.toString() !== cancelledBy.toString()) {
        throw new Error("You can only cancel your own leave requests");
      }

      if (leave.status === "approved" && new Date() >= leave.startDate) {
        throw new Error(
          "Cannot cancel approved leave that has already started"
        );
      }

      leave.status = "cancelled";
      leave.comments.push({
        userId: cancelledBy,
        comment: "Leave request cancelled by employee",
      });

      await leave.save();

      // Log audit trail
      await this.auditService.logLeaveAction(
        "leave_request_cancelled",
        cancelledBy,
        leave._id,
        { totalDays: leave.totalDays }
      );

      return leave;
    } catch (error) {
      throw new Error(`Error cancelling leave request: ${error.message}`);
    }
  }

  // Get leave requests with filtering
  async getLeaveRequests(filters = {}) {
    try {
      const query = { isActive: true };

      if (filters.employeeId) {
        query.employeeId = filters.employeeId;
      }

      if (filters.status) {
        query.status = filters.status;
      }

      if (filters.leaveType) {
        query.leaveType = filters.leaveType;
      }

      if (filters.startDate && filters.endDate) {
        query.$or = [
          {
            startDate: {
              $gte: new Date(filters.startDate),
              $lte: new Date(filters.endDate),
            },
          },
          {
            endDate: {
              $gte: new Date(filters.startDate),
              $lte: new Date(filters.endDate),
            },
          },
        ];
      }

      const leaves = await Leave.find(query)
        .populate("employeeId", "name email department")
        .populate("approvedBy", "name email")
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 });

      return leaves;
    } catch (error) {
      throw new Error(`Error fetching leave requests: ${error.message}`);
    }
  }

  // Get leave statistics
  async getLeaveStatistics(filters = {}) {
    try {
      const matchStage = { isActive: true };

      if (filters.employeeId) {
        matchStage.employeeId = filters.employeeId;
      }

      if (filters.year) {
        const startOfYear = new Date(filters.year, 0, 1);
        const endOfYear = new Date(filters.year, 11, 31);
        matchStage.startDate = { $gte: startOfYear, $lte: endOfYear };
      }

      const stats = await Leave.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            approvedRequests: {
              $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] },
            },
            rejectedRequests: {
              $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] },
            },
            pendingRequests: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            totalDaysRequested: { $sum: "$totalDays" },
            approvedDays: {
              $sum: {
                $cond: [{ $eq: ["$status", "approved"] }, "$totalDays", 0],
              },
            },
          },
        },
      ]);

      return stats.length > 0
        ? stats[0]
        : {
            totalRequests: 0,
            approvedRequests: 0,
            rejectedRequests: 0,
            pendingRequests: 0,
            totalDaysRequested: 0,
            approvedDays: 0,
          };
    } catch (error) {
      throw new Error(`Error getting leave statistics: ${error.message}`);
    }
  }

  // Calculate leave deductions for payroll
  async calculateLeaveDeductions(employeeId, month, year) {
    try {
      const startOfMonth = new Date(year, month - 1, 1);
      const endOfMonth = new Date(year, month, 0);

      const leaves = await Leave.find({
        employeeId: employeeId,
        $or: [
          {
            startDate: { $gte: startOfMonth, $lte: endOfMonth },
          },
          {
            endDate: { $gte: startOfMonth, $lte: endOfMonth },
          },
          {
            startDate: { $lte: startOfMonth },
            endDate: { $gte: endOfMonth },
          },
        ],
      });

      let deductions = {
        approvedLeave: 0, // Paid leave
        unapprovedLeave: 0, // Single deduction
        noNoticeLeave: 0, // Double deduction
      };

      for (const leave of leaves) {
        let daysInMonth = 0;

        // Calculate days that fall within the month
        const leaveStart = new Date(Math.max(leave.startDate, startOfMonth));
        const leaveEnd = new Date(Math.min(leave.endDate, endOfMonth));

        if (leaveStart <= leaveEnd) {
          daysInMonth =
            Math.ceil((leaveEnd - leaveStart) / (1000 * 60 * 60 * 24)) + 1;
        }

        if (leave.status === "approved") {
          deductions.approvedLeave += daysInMonth;
        } else if (leave.status === "rejected" || leave.status === "pending") {
          if (leave.hasNotice) {
            deductions.unapprovedLeave += daysInMonth;
          } else {
            deductions.noNoticeLeave += daysInMonth;
          }
        }
      }

      return deductions;
    } catch (error) {
      throw new Error(`Error calculating leave deductions: ${error.message}`);
    }
  }
}

module.exports = LeaveService;
