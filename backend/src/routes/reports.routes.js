const express = require("express");
const router = express.Router();
const reportsController = require("../controllers/reports.controller");
const { authenticate } = require("../middleware/auth");
const {
  validateReportAccess,
  validateApprovalPermissions,
  validateExportPermissions,
  filterReportData,
  validateReportLimits,
  logReportAccess,
} = require("../middleware/reporting");

// Apply authentication to all routes
router.use(authenticate);

// GET /api/reports - Get all reports with filtering
router.get(
  "/",
  filterReportData,
  logReportAccess,
  reportsController.getReports
);

// GET /api/reports/dashboard - Get dashboard reports
router.get(
  "/dashboard",
  filterReportData,
  reportsController.getDashboardReports
);

// GET /api/reports/filters - Get available filter options
router.get("/filters", reportsController.getFilterOptions);

// GET /api/reports/filters/presets - Get saved filter presets
router.get("/filters/presets", reportsController.getFilterPresets);

// POST /api/reports/filters/save - Save filter preset
router.post(
  "/filters/save",
  validateReportAccess,
  reportsController.saveFilterPreset
);

// POST /api/reports/advanced-filter - Advanced filtering
router.post(
  "/advanced-filter",
  validateReportAccess,
  reportsController.advancedFilter
);

// POST /api/reports/schedule - Schedule report generation
router.post(
  "/schedule",
  validateReportAccess,
  reportsController.scheduleReport
);

// POST /api/reports/manual - Submit manual task report
router.post(
  "/manual",
  validateReportAccess,
  logReportAccess,
  reportsController.submitManualReport
);

// GET /api/reports/pending-approval - Get reports pending approval
router.get(
  "/pending-approval",
  validateApprovalPermissions,
  reportsController.getPendingApprovalReports
);

// GET /api/reports/my-submissions - Get user's submitted reports
router.get("/my-submissions", reportsController.getMySubmissions);

// GET /api/reports/approved-dashboard - Get approved reports for dashboard
router.get(
  "/approved-dashboard",
  filterReportData,
  reportsController.getApprovedDashboard
);

// PUT /api/reports/:id/process-approval - Process manual report approval
router.put(
  "/:id/process-approval",
  validateApprovalPermissions,
  validateReportAccess,
  logReportAccess,
  reportsController.processApproval
);

// POST /api/reports/generate - Generate new report
router.post(
  "/generate",
  validateReportLimits,
  validateReportAccess,
  logReportAccess,
  reportsController.generateReport
);

// GET /api/reports/:id - Get specific report
router.get(
  "/:id",
  validateReportAccess,
  logReportAccess,
  reportsController.getReport
);

// PUT /api/reports/:id/approve - Approve/reject manual report
router.put(
  "/:id/approve",
  validateApprovalPermissions,
  validateReportAccess,
  logReportAccess,
  reportsController.approveReport
);

// POST /api/reports/:id/share - Share report with users
router.post(
  "/:id/share",
  validateReportAccess,
  logReportAccess,
  reportsController.shareReport
);

// DELETE /api/reports/:id - Delete report
router.delete(
  "/:id",
  validateReportAccess,
  logReportAccess,
  reportsController.deleteReport
);

// GET /api/reports/:id/export - Export report
router.get(
  "/:id/export",
  validateExportPermissions,
  validateReportAccess,
  logReportAccess,
  async (req, res) => {
    try {
      const { format = "pdf" } = req.query;
      const reportingService = require("../services/reporting.service");

      const exportData = await reportingService.exportReport(
        req.params.id,
        format
      );

      res.json({
        success: true,
        data: exportData,
        message: "Report exported successfully",
      });
    } catch (error) {
      console.error("Report export error:", error);
      res.status(500).json({
        success: false,
        message: "Error exporting report",
      });
    }
  }
);

module.exports = router;
