const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth");
const { requirePermission } = require("../middleware/permissions");
const {
  getDashboardStats,
  getRecentActivities,
  getTeamPerformance,
} = require("../controllers/dashboard.controller");

// All dashboard routes require authentication
router.use(authenticate);

/**
 * @route GET /api/dashboard/stats
 * @desc Get comprehensive dashboard statistics
 * @access Private - requires dashboard view permission
 */
router.get(
  "/stats",
  requirePermission("dashboard-view-self"),
  getDashboardStats
);

/**
 * @route GET /api/dashboard/recent-activities
 * @desc Get recent activities for dashboard
 * @access Private - requires dashboard view permission
 */
router.get(
  "/recent-activities",
  requirePermission("dashboard-view-self"),
  getRecentActivities
);

/**
 * @route GET /api/dashboard/team-performance
 * @desc Get team performance data
 * @access Private - requires team view permission
 */
router.get(
  "/team-performance",
  requirePermission("team-view"),
  getTeamPerformance
);

module.exports = router;
