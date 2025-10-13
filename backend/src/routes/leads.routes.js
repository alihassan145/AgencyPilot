const express = require("express");
const router = express.Router();
const {
  getLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  addNote,
  convertLead,
  getLeadsStats,
} = require("../controllers/leads.controller");
const leadsService = require("../services/leads.service");
const { authenticate } = require("../middleware/auth");
const { requirePermission } = require("../middleware/permissions");
const {
  validateCreateLead,
  validateUpdateLead,
  validateAddNote,
  validateConvertLead,
  handleValidationErrors,
  validateBusinessRules,
} = require("../middleware/leadsValidation");
const {
  trackLeadActivity,
  ACTIVITY_TYPES,
} = require("../middleware/leadActivity");
const { asyncHandler } = require("../utils/asyncHandler");

// Apply authentication to all routes
router.use(authenticate);

// @desc    Get leads statistics
// @route   GET /api/leads/stats
// @access  Private (leads-view permission)
router.get("/stats", requirePermission("leads-view"), getLeadsStats);

// @desc    Send follow-up reminder
// @route   POST /api/leads/:id/remind
// @access  Private (leads-edit permission)
router.post(
  "/:id/remind",
  requirePermission("leads-edit"),
  trackLeadActivity(ACTIVITY_TYPES.REMINDER_SENT),
  asyncHandler(async (req, res) => {
    const leadNotificationService = require("../services/leadNotification.service");

    const notification = await leadNotificationService.createFollowUpReminder(
      req.params.id,
      req.user._id
    );

    res.json({
      success: true,
      data: notification,
    });
  })
);

// @desc    Get lead notification analytics
// @route   GET /api/leads/notifications/analytics
// @access  Private (leads-view permission)
router.get(
  "/notifications/analytics",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leadNotificationService = require("../services/leadNotification.service");
    const { startDate, endDate } = req.query;

    const analytics =
      await leadNotificationService.getLeadNotificationAnalytics(req.user._id, {
        start: startDate,
        end: endDate,
      });

    res.json({
      success: true,
      data: analytics,
    });
  })
);

// @desc    Get pipeline overview
// @route   GET /api/leads/pipeline
// @access  Private (leads-view permission)
router.get(
  "/pipeline",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const dateRange = {};
    if (startDate) dateRange.startDate = startDate;
    if (endDate) dateRange.endDate = endDate;

    const pipeline = await leadsService.getPipelineOverview(
      req.user,
      dateRange
    );

    res.json({
      success: true,
      data: pipeline,
    });
  })
);

// @desc    Get performance metrics
// @route   GET /api/leads/performance
// @access  Private (leads-view permission)
router.get(
  "/performance",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const dateRange = {};
    if (startDate) dateRange.startDate = startDate;
    if (endDate) dateRange.endDate = endDate;

    const metrics = await leadsService.getPerformanceMetrics(
      req.user,
      dateRange
    );

    res.json({
      success: true,
      data: metrics,
    });
  })
);

// @desc    Get source analysis
// @route   GET /api/leads/sources
// @access  Private (leads-view permission)
router.get(
  "/sources",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const dateRange = {};
    if (startDate) dateRange.startDate = startDate;
    if (endDate) dateRange.endDate = endDate;

    const analysis = await leadsService.getSourceAnalysis(req.user, dateRange);

    res.json({
      success: true,
      data: analysis,
    });
  })
);

// @desc    Get follow-up leads
// @route   GET /api/leads/followup
// @access  Private (leads-view permission)
router.get(
  "/followup",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leads = await leadsService.getFollowUpLeads(req.user);

    res.json({
      success: true,
      data: leads,
    });
  })
);

// @desc    Get overdue leads
// @route   GET /api/leads/overdue
// @access  Private (leads-view permission)
router.get(
  "/overdue",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const { days = 7 } = req.query;
    const leads = await leadsService.getOverdueLeads(req.user, parseInt(days));

    res.json({
      success: true,
      data: leads,
    });
  })
);

// @desc    Get nurturing recommendations
// @route   GET /api/leads/recommendations
// @access  Private (leads-view permission)
router.get(
  "/recommendations",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const recommendations = await leadsService.getNurturingRecommendations(
      req.user
    );

    res.json({
      success: true,
      data: recommendations,
    });
  })
);

// @desc    Get lead velocity
// @route   GET /api/leads/velocity
// @access  Private (leads-view permission)
router.get(
  "/velocity",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const dateRange = {};
    if (startDate) dateRange.startDate = startDate;
    if (endDate) dateRange.endDate = endDate;

    const velocity = await leadsService.getLeadVelocity(req.user, dateRange);

    res.json({
      success: true,
      data: velocity,
    });
  })
);

// @desc    Get all leads
// @route   GET /api/leads
// @access  Private (leads-view permission)
router.get("/", requirePermission("leads-view"), getLeads);

// @desc    Create new lead
// @route   POST /api/leads
// @access  Private (leads-add permission)
router.post(
  "/",
  requirePermission("leads-add"),
  validateCreateLead,
  handleValidationErrors,
  trackLeadActivity(ACTIVITY_TYPES.CREATED),
  createLead
);

// @desc    Get single lead
// @route   GET /api/leads/:id
// @access  Private (leads-view permission)
router.get(
  "/:id",
  requirePermission("leads-view"),
  trackLeadActivity(ACTIVITY_TYPES.VIEWED),
  getLead
);

// @desc    Update lead
// @route   PUT /api/leads/:id
// @access  Private (leads-edit permission)
router.put(
  "/:id",
  requirePermission("leads-edit"),
  validateUpdateLead,
  handleValidationErrors,
  validateBusinessRules,
  trackLeadActivity(ACTIVITY_TYPES.UPDATED),
  updateLead
);

// @desc    Delete lead
// @route   DELETE /api/leads/:id
// @access  Private (leads-delete permission)
router.delete("/:id", requirePermission("leads-delete"), deleteLead);

// @desc    Add note to lead
// @route   POST /api/leads/:id/notes
// @access  Private (leads-edit permission)
router.post(
  "/:id/notes",
  requirePermission("leads-edit"),
  validateAddNote,
  handleValidationErrors,
  trackLeadActivity(ACTIVITY_TYPES.NOTE_ADDED),
  addNote
);

// @desc    Convert lead to client
// @route   POST /api/leads/:id/convert
// @access  Private (leads-edit and clients-add permissions)
router.post(
  "/:id/convert",
  requirePermission("leads-edit"),
  requirePermission("clients-add"),
  validateConvertLead,
  handleValidationErrors,
  trackLeadActivity(ACTIVITY_TYPES.CONVERTED),
  convertLead
);

// @desc    Trigger follow-up reminders manually (admin only)
// @route   POST /api/leads/scheduler/followup-reminders
// @access  Private (admin only)
router.post(
  "/scheduler/followup-reminders",
  requirePermission("leads-edit"),
  asyncHandler(async (req, res) => {
    // Only allow admins to trigger manual reminders
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only administrators can trigger manual reminders",
      });
    }

    const leadSchedulerService = require("../services/leadScheduler.service");
    const result = await leadSchedulerService.triggerFollowUpReminders();

    res.json({
      success: true,
      message: `Sent ${result.count} follow-up reminders`,
      data: result,
    });
  })
);

// @desc    Trigger overdue alerts manually (admin only)
// @route   POST /api/leads/scheduler/overdue-alerts
// @access  Private (admin only)
router.post(
  "/scheduler/overdue-alerts",
  requirePermission("leads-edit"),
  asyncHandler(async (req, res) => {
    // Only allow admins to trigger manual alerts
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only administrators can trigger manual alerts",
      });
    }

    const { days = 7 } = req.body;
    const leadSchedulerService = require("../services/leadScheduler.service");
    const result = await leadSchedulerService.triggerOverdueAlerts(
      parseInt(days)
    );

    res.json({
      success: true,
      message: `Sent ${result.count} overdue alerts`,
      data: result,
    });
  })
);

// @desc    Get scheduler status (admin only)
// @route   GET /api/leads/scheduler/status
// @access  Private (admin only)
router.get(
  "/scheduler/status",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    // Only allow admins to view scheduler status
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only administrators can view scheduler status",
      });
    }

    const leadSchedulerService = require("../services/leadScheduler.service");
    const status = leadSchedulerService.getJobStatus();

    res.json({
      success: true,
      data: status,
    });
  })
);

// @desc    Get conversion analytics
// @route   GET /api/leads/analytics/conversion
// @access  Private (leads-view permission)
router.get(
  "/analytics/conversion",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leadAnalyticsService = require("../services/leadAnalytics.service");
    const { startDate, endDate } = req.query;

    const analytics = await leadAnalyticsService.getConversionAnalytics(
      req.user,
      { startDate, endDate }
    );

    res.json({
      success: true,
      data: analytics,
    });
  })
);

// @desc    Get ROI analysis
// @route   GET /api/leads/analytics/roi
// @access  Private (leads-view permission)
router.get(
  "/analytics/roi",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leadAnalyticsService = require("../services/leadAnalytics.service");
    const { startDate, endDate } = req.query;

    const analysis = await leadAnalyticsService.getROIAnalysis(req.user, {
      startDate,
      endDate,
    });

    res.json({
      success: true,
      data: analysis,
    });
  })
);

// @desc    Get assignment optimization
// @route   GET /api/leads/analytics/assignment-optimization
// @access  Private (leads-view permission)
router.get(
  "/analytics/assignment-optimization",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leadAnalyticsService = require("../services/leadAnalytics.service");

    const optimization = await leadAnalyticsService.getAssignmentOptimization(
      req.user
    );

    res.json({
      success: true,
      data: optimization,
    });
  })
);

// @desc    Get advanced filtered leads
// @route   GET /api/leads/advanced-filter
// @access  Private (leads-view permission)
router.get(
  "/advanced-filter",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leadAnalyticsService = require("../services/leadAnalytics.service");

    const result = await leadAnalyticsService.getAdvancedLeadFilters(
      req.user,
      req.query
    );

    res.json({
      success: true,
      data: result.leads,
      pagination: result.pagination,
      appliedFilters: result.filters,
    });
  })
);

// @desc    Get dashboard metrics
// @route   GET /api/leads/analytics/dashboard
// @access  Private (leads-view permission)
router.get(
  "/analytics/dashboard",
  requirePermission("leads-view"),
  asyncHandler(async (req, res) => {
    const leadAnalyticsService = require("../services/leadAnalytics.service");
    const { startDate, endDate } = req.query;

    const metrics = await leadAnalyticsService.getDashboardMetrics(req.user, {
      startDate,
      endDate,
    });

    res.json({
      success: true,
      data: metrics,
    });
  })
);

module.exports = router;
