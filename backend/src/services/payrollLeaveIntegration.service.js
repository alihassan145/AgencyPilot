const LeaveService = require("./leave.service");
const Leave = require("../models/Leave");

class PayrollLeaveIntegrationService {
  constructor() {
    this.leaveService = new LeaveService();
  }

  /**
   * Calculate leave deductions for payroll processing
   * @param {string} employeeId - Employee ID
   * @param {number} month - Month (1-12)
   * @param {number} year - Year
   * @param {number} baseSalary - Employee's base salary
   * @returns {Object} Leave deduction details
   */
  async calculateLeaveDeductions(employeeId, month, year, baseSalary) {
    try {
      const startOfMonth = new Date(year, month - 1, 1);
      const endOfMonth = new Date(year, month, 0);
      const workingDaysInMonth = this.getWorkingDaysInMonth(year, month);
      const dailySalary = baseSalary / workingDaysInMonth;

      // Get all leaves that overlap with the month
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
        approvedLeave: {
          days: 0,
          amount: 0,
          description: "Paid leave (approved)",
        },
        unapprovedLeave: {
          days: 0,
          amount: 0,
          description: "Unpaid leave (single deduction)",
        },
        noNoticeLeave: {
          days: 0,
          amount: 0,
          description: "Unpaid leave (double deduction for no notice)",
        },
        totalDeduction: 0,
        details: [],
      };

      for (const leave of leaves) {
        const daysInMonth = this.calculateDaysInMonth(
          leave,
          startOfMonth,
          endOfMonth
        );

        if (daysInMonth > 0) {
          const leaveDetail = {
            leaveId: leave._id,
            leaveType: leave.leaveType,
            startDate: leave.startDate,
            endDate: leave.endDate,
            daysInMonth,
            status: leave.status,
            hasNotice: leave.hasNotice,
          };

          if (leave.status === "approved") {
            // Approved leave is paid (no deduction)
            deductions.approvedLeave.days += daysInMonth;
            leaveDetail.deductionAmount = 0;
            leaveDetail.deductionType = "paid";
          } else if (
            leave.status === "rejected" ||
            leave.status === "pending"
          ) {
            if (leave.hasNotice) {
              // Single deduction for unapproved leave with notice
              const deductionAmount = dailySalary * daysInMonth;
              deductions.unapprovedLeave.days += daysInMonth;
              deductions.unapprovedLeave.amount += deductionAmount;
              leaveDetail.deductionAmount = deductionAmount;
              leaveDetail.deductionType = "single";
            } else {
              // Double deduction for leave without notice
              const deductionAmount = dailySalary * daysInMonth * 2;
              deductions.noNoticeLeave.days += daysInMonth;
              deductions.noNoticeLeave.amount += deductionAmount;
              leaveDetail.deductionAmount = deductionAmount;
              leaveDetail.deductionType = "double";
            }
          }

          deductions.details.push(leaveDetail);
        }
      }

      // Calculate total deduction
      deductions.totalDeduction =
        deductions.unapprovedLeave.amount + deductions.noNoticeLeave.amount;

      return {
        employeeId,
        month,
        year,
        baseSalary,
        dailySalary,
        workingDaysInMonth,
        deductions,
        netSalaryAfterLeaveDeductions: baseSalary - deductions.totalDeduction,
      };
    } catch (error) {
      throw new Error(`Error calculating leave deductions: ${error.message}`);
    }
  }

  /**
   * Calculate how many days of a leave fall within a specific month
   * @param {Object} leave - Leave object
   * @param {Date} monthStart - Start of month
   * @param {Date} monthEnd - End of month
   * @returns {number} Number of days in the month
   */
  calculateDaysInMonth(leave, monthStart, monthEnd) {
    const leaveStart = new Date(Math.max(leave.startDate, monthStart));
    const leaveEnd = new Date(Math.min(leave.endDate, monthEnd));

    if (leaveStart <= leaveEnd) {
      return Math.ceil((leaveEnd - leaveStart) / (1000 * 60 * 60 * 24)) + 1;
    }

    return 0;
  }

  /**
   * Get working days in a month (excluding weekends)
   * @param {number} year - Year
   * @param {number} month - Month (1-12)
   * @returns {number} Number of working days
   */
  getWorkingDaysInMonth(year, month) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    let workingDays = 0;

    for (
      let date = new Date(startDate);
      date <= endDate;
      date.setDate(date.getDate() + 1)
    ) {
      const dayOfWeek = date.getDay();
      // Exclude Saturdays (6) and Sundays (0)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        workingDays++;
      }
    }

    return workingDays;
  }

  /**
   * Get leave summary for payroll report
   * @param {string} employeeId - Employee ID
   * @param {number} month - Month (1-12)
   * @param {number} year - Year
   * @returns {Object} Leave summary for payroll
   */
  async getLeavePayrollSummary(employeeId, month, year) {
    try {
      const deductionDetails = await this.calculateLeaveDeductions(
        employeeId,
        month,
        year,
        0
      );

      return {
        totalLeaveDays:
          deductionDetails.deductions.approvedLeave.days +
          deductionDetails.deductions.unapprovedLeave.days +
          deductionDetails.deductions.noNoticeLeave.days,
        paidLeaveDays: deductionDetails.deductions.approvedLeave.days,
        unpaidLeaveDays:
          deductionDetails.deductions.unapprovedLeave.days +
          deductionDetails.deductions.noNoticeLeave.days,
        leaveDeductionDays:
          deductionDetails.deductions.unapprovedLeave.days +
          deductionDetails.deductions.noNoticeLeave.days * 2, // Double deduction
        workingDaysInMonth: deductionDetails.workingDaysInMonth,
        effectiveWorkingDays:
          deductionDetails.workingDaysInMonth -
          deductionDetails.deductions.approvedLeave.days -
          deductionDetails.deductions.unapprovedLeave.days -
          deductionDetails.deductions.noNoticeLeave.days,
        leaveBreakdown: deductionDetails.deductions.details,
      };
    } catch (error) {
      throw new Error(`Error getting leave payroll summary: ${error.message}`);
    }
  }

  /**
   * Validate leave policy compliance for payroll
   * @param {string} employeeId - Employee ID
   * @param {number} year - Year
   * @returns {Object} Compliance report
   */
  async validateLeaveCompliance(employeeId, year) {
    try {
      const balances = await this.leaveService.getAllLeaveBalances(
        employeeId,
        year
      );
      const policy = this.leaveService.getLeavePolicy();

      const compliance = {
        employeeId,
        year,
        compliant: true,
        violations: [],
        warnings: [],
      };

      for (const [leaveType, balance] of Object.entries(balances)) {
        const policyLimit = policy[leaveType]?.maxDays || 0;

        if (balance.used > policyLimit) {
          compliance.compliant = false;
          compliance.violations.push({
            leaveType,
            used: balance.used,
            limit: policyLimit,
            excess: balance.used - policyLimit,
            message: `Exceeded ${leaveType} leave limit by ${
              balance.used - policyLimit
            } days`,
          });
        } else if (balance.used > policyLimit * 0.9) {
          compliance.warnings.push({
            leaveType,
            used: balance.used,
            limit: policyLimit,
            remaining: policyLimit - balance.used,
            message: `Approaching ${leaveType} leave limit (${balance.remaining} days remaining)`,
          });
        }
      }

      return compliance;
    } catch (error) {
      throw new Error(`Error validating leave compliance: ${error.message}`);
    }
  }

  /**
   * Generate leave report for payroll processing
   * @param {Array} employeeIds - Array of employee IDs
   * @param {number} month - Month (1-12)
   * @param {number} year - Year
   * @returns {Object} Comprehensive leave report
   */
  async generatePayrollLeaveReport(employeeIds, month, year) {
    try {
      const report = {
        month,
        year,
        generatedAt: new Date(),
        employees: [],
        summary: {
          totalEmployees: employeeIds.length,
          totalLeaveDays: 0,
          totalPaidDays: 0,
          totalUnpaidDays: 0,
          totalDeductionDays: 0,
        },
      };

      for (const employeeId of employeeIds) {
        const employeeSummary = await this.getLeavePayrollSummary(
          employeeId,
          month,
          year
        );
        employeeSummary.employeeId = employeeId;

        report.employees.push(employeeSummary);

        // Update summary
        report.summary.totalLeaveDays += employeeSummary.totalLeaveDays;
        report.summary.totalPaidDays += employeeSummary.paidLeaveDays;
        report.summary.totalUnpaidDays += employeeSummary.unpaidLeaveDays;
        report.summary.totalDeductionDays += employeeSummary.leaveDeductionDays;
      }

      return report;
    } catch (error) {
      throw new Error(
        `Error generating payroll leave report: ${error.message}`
      );
    }
  }
}

module.exports = PayrollLeaveIntegrationService;
