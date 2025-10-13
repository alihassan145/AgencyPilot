const express = require("express");
const router = express.Router();
const leavesController = require("../controllers/leaves.controller");
const { authenticate } = require("../middleware/auth");
const { requirePermission } = require("../middleware/permissions");
const {
  validateLeaveSubmission,
  validateLeaveApproval,
  validateLeaveRejection,
  validateLeaveUpdate,
  validateLeaveComment,
  handleValidationErrors,
  validateLeaveBusinessRules,
  validateLeavePermissions,
} = require("../middleware/leaveValidation");

// Apply authentication to all routes
router.use(authenticate);

// Submit leave request
router.post(
  "/",
  requirePermission("leaves-add"),
  validateLeaveSubmission,
  handleValidationErrors,
  validateLeaveBusinessRules,
  leavesController.submitLeaveRequest
);

// Get leave requests (with role-based filtering)
router.get(
  "/",
  requirePermission("leaves-view"),
  leavesController.getLeaveRequests
);

// Get leave calendar data
router.get(
  "/calendar",
  requirePermission("leaves-view"),
  leavesController.getLeaveCalendar
);

// Leave policy management
router.get(
  "/policies",
  requirePermission("leaves-approve"),
  leavesController.getLeavePolicies
);

router.put(
  "/policies",
  requirePermission("leaves-approve"),
  leavesController.updateLeavePolicies
);

// Get today's leave summary
router.get(
  "/today",
  requirePermission("leaves-view"),
  leavesController.getTodaysSummary
);

// Get upcoming leaves
router.get(
  "/upcoming",
  requirePermission("leaves-view"),
  leavesController.getUpcomingLeaves
);

// Get leave statistics
router.get(
  "/statistics",
  requirePermission("leaves-view"),
  leavesController.getLeaveStatistics
);

// Get leave balance for an employee
router.get(
  "/balance/:employeeId",
  requirePermission("leaves-view"),
  leavesController.getLeaveBalance
);

// Get specific leave request
router.get(
  "/:id",
  requirePermission("leaves-view"),
  leavesController.getLeaveRequest
);

// Update leave request (before approval)
router.put(
  "/:id",
  requirePermission("leaves-edit"),
  validateLeaveUpdate,
  handleValidationErrors,
  validateLeaveBusinessRules,
  leavesController.updateLeaveRequest
);

// Approve leave request
router.post(
  "/:id/approve",
  requirePermission("leaves-approve"),
  validateLeavePermissions("approve"),
  validateLeaveApproval,
  handleValidationErrors,
  leavesController.approveLeaveRequest
);

// Reject leave request
router.post(
  "/:id/reject",
  requirePermission("leaves-approve"),
  validateLeavePermissions("reject"),
  validateLeaveRejection,
  handleValidationErrors,
  leavesController.rejectLeaveRequest
);

// Cancel leave request
router.post(
  "/:id/cancel",
  requirePermission("leaves-edit"),
  leavesController.cancelLeaveRequest
);

// Add comment to leave request
router.post(
  "/:id/comments",
  requirePermission("leaves-view"),
  validateLeaveComment,
  handleValidationErrors,
  leavesController.addComment
);

// Payroll integration endpoints
router.get(
  "/payroll/deductions/:employeeId",
  requirePermission("payroll-view"),
  leavesController.getLeaveDeductions
);

router.get(
  "/payroll/summary/:employeeId",
  requirePermission("payroll-view"),
  leavesController.getLeavePayrollSummary
);

router.get(
  "/payroll/report",
  requirePermission("payroll-view"),
  leavesController.generatePayrollLeaveReport
);

router.get(
  "/compliance/:employeeId",
  requirePermission("leaves-view"),
  leavesController.getLeaveCompliance
);

module.exports = router;
