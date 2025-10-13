const express = require("express");
const router = express.Router();
const payrollController = require("../controllers/payroll.controller");
const { authenticate } = require("../middleware/auth");
const { requirePermission } = require("../middleware/permissions");

// All payroll routes require authentication
router.use(authenticate);

// Payroll configuration routes
router.get(
  "/config/:userId",
  requirePermission("payroll-view"),
  payrollController.getPayrollConfig
);

router.post(
  "/config/:userId",
  requirePermission("payroll-edit"),
  payrollController.createOrUpdatePayrollConfig
);

router.put(
  "/config/:userId",
  requirePermission("payroll-edit"),
  payrollController.createOrUpdatePayrollConfig
);

// Payroll calculation and processing routes
router.get(
  "/calculate/:userId/:month/:year",
  requirePermission("payroll-view"),
  payrollController.calculatePayroll
);

router.post(
  "/calculate/:userId/:month/:year",
  requirePermission("payroll-edit"),
  payrollController.calculatePayroll
);

router.post(
  "/process/:userId/:month/:year",
  requirePermission("payroll-edit"),
  payrollController.processPayroll
);

// Payroll records routes
router.get(
  "/records",
  requirePermission("payroll-view"),
  payrollController.getPayrollRecords
);

router.get(
  "/records/:recordId",
  requirePermission("payroll-view"),
  payrollController.getPayrollRecord
);

// Payroll approval routes
router.post(
  "/records/:recordId/approve",
  requirePermission("payroll-approve"),
  payrollController.approvePayroll
);

// Payroll reporting and analytics routes
router.get(
  "/summary",
  requirePermission("payroll-view"),
  payrollController.getPayrollSummary
);

router.get(
  "/export",
  requirePermission("payroll-export"),
  payrollController.exportPayroll
);

// Personal payroll routes for employees (Requirements 15.4, 15.5)
router.get("/my-details", payrollController.getMyPayrollDetails);

router.get("/breakdown/:recordId", payrollController.getPayrollBreakdown);

router.get("/analytics", payrollController.getPayrollAnalytics);

router.get("/export/personal", payrollController.exportMyPayroll);

router.get("/my-summary", payrollController.getEmployeePayrollSummary);

module.exports = router;
