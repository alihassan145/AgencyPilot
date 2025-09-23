const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const { AuditService } = require("../services/audit.service");
const { query, param } = require("express-validator");
const { validate } = require("../middleware/validate");

// All audit endpoints require admin access
router.use(authenticate, allowRoles("admin"));

// Get audit trail with filtering
router.get(
  "/",
  [
    query("userId").optional().isMongoId(),
    query("targetUserId").optional().isMongoId(),
    query("action").optional().isString(),
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
    query("limit").optional().isInt({ min: 1, max: 1000 }).toInt(),
    query("skip").optional().isInt({ min: 0 }).toInt(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const filters = {
        userId: req.query.userId,
        targetUserId: req.query.targetUserId,
        action: req.query.action,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        limit: req.query.limit || 100,
        skip: req.query.skip || 0,
      };

      const auditTrail = await AuditService.getAuditTrail(filters);
      res.json(auditTrail);
    } catch (err) {
      next(err);
    }
  }
);

// Get audit statistics
router.get(
  "/stats",
  [
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const filters = {
        startDate: req.query.startDate,
        endDate: req.query.endDate,
      };

      const stats = await AuditService.getAuditStats(filters);
      res.json(stats);
    } catch (err) {
      next(err);
    }
  }
);

// Get role change history
router.get("/roles", async (req, res, next) => {
  try {
    const roleChanges = await AuditService.getAuditTrail({
      action: "role_change",
      limit: 200,
    });
    res.json(roleChanges);
  } catch (err) {
    next(err);
  }
});

// Get permission change history
router.get("/permissions", async (req, res, next) => {
  try {
    const permissionChanges = await AuditService.getAuditTrail({
      action: "permission_update",
      limit: 200,
    });
    res.json(permissionChanges);
  } catch (err) {
    next(err);
  }
});

// Get access attempt history (failed attempts only)
router.get("/access", async (req, res, next) => {
  try {
    const accessAttempts = await AuditService.getAuditTrail({
      action: "access_attempt",
      limit: 500,
    });
    res.json(accessAttempts);
  } catch (err) {
    next(err);
  }
});

// Get login activity (success and failures)
router.get(
  "/login-activity",
  [
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
    query("limit").optional().isInt({ min: 1, max: 1000 }).toInt(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const filters = {
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        limit: req.query.limit || 200,
      };

      const [successfulLogins, failedLogins] = await Promise.all([
        AuditService.getAuditTrail({ ...filters, action: "login_success" }),
        AuditService.getAuditTrail({ ...filters, action: "login_failed" }),
      ]);

      res.json({
        successful: successfulLogins,
        failed: failedLogins,
        summary: {
          successfulCount: successfulLogins.length,
          failedCount: failedLogins.length,
          totalAttempts: successfulLogins.length + failedLogins.length,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Get security alerts (suspicious activities)
router.get(
  "/security-alerts",
  [
    query("severity").optional().isIn(["low", "medium", "high", "critical"]),
    query("limit").optional().isInt({ min: 1, max: 500 }).toInt(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { severity, limit = 100 } = req.query;

      // Get various security-related events
      const [failedAccess, failedLogins, roleChanges, permissionChanges] =
        await Promise.all([
          AuditService.getAuditTrail({ action: "access_attempt", limit: 50 }),
          AuditService.getAuditTrail({ action: "login_failed", limit: 50 }),
          AuditService.getAuditTrail({ action: "role_change", limit: 20 }),
          AuditService.getAuditTrail({
            action: "permission_update",
            limit: 20,
          }),
        ]);

      const alerts = [];

      // Analyze failed access attempts
      failedAccess.forEach((attempt) => {
        alerts.push({
          id: attempt._id,
          type: "failed_access",
          severity: "medium",
          timestamp: attempt.createdAt,
          message: `Failed access attempt to ${attempt.resource}`,
          details: attempt.details,
          userId: attempt.userId,
          ipAddress: attempt.ipAddress,
        });
      });

      // Analyze failed logins
      failedLogins.forEach((login) => {
        alerts.push({
          id: login._id,
          type: "failed_login",
          severity: "high",
          timestamp: login.createdAt,
          message: `Failed login attempt for ${login.details?.email}`,
          details: login.details,
          ipAddress: login.ipAddress,
        });
      });

      // Analyze role changes
      roleChanges.forEach((change) => {
        alerts.push({
          id: change._id,
          type: "role_change",
          severity: change.newValue === "admin" ? "critical" : "medium",
          timestamp: change.createdAt,
          message: `Role changed from ${change.oldValue} to ${change.newValue}`,
          details: change.details,
          userId: change.userId,
          targetUserId: change.targetUserId,
        });
      });

      // Filter by severity if specified
      let filteredAlerts = alerts;
      if (severity) {
        filteredAlerts = alerts.filter((alert) => alert.severity === severity);
      }

      // Sort by timestamp (newest first) and limit
      filteredAlerts.sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      );
      filteredAlerts = filteredAlerts.slice(0, limit);

      res.json({
        alerts: filteredAlerts,
        summary: {
          total: filteredAlerts.length,
          critical: filteredAlerts.filter((a) => a.severity === "critical")
            .length,
          high: filteredAlerts.filter((a) => a.severity === "high").length,
          medium: filteredAlerts.filter((a) => a.severity === "medium").length,
          low: filteredAlerts.filter((a) => a.severity === "low").length,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Get user activity summary
router.get(
  "/user-activity/:userId",
  [
    param("userId").isMongoId(),
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { userId } = req.params;
      const filters = {
        userId,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
        limit: 1000,
      };

      const userActivity = await AuditService.getAuditTrail(filters);

      // Analyze activity patterns
      const activitySummary = {
        totalActions: userActivity.length,
        actionTypes: {},
        timeRange: {
          start: req.query.startDate,
          end: req.query.endDate,
        },
        recentActivity: userActivity.slice(0, 10),
      };

      userActivity.forEach((activity) => {
        activitySummary.actionTypes[activity.action] =
          (activitySummary.actionTypes[activity.action] || 0) + 1;
      });

      res.json(activitySummary);
    } catch (err) {
      next(err);
    }
  }
);

// Export audit data (CSV format)
router.get(
  "/export",
  [
    query("format").optional().isIn(["json", "csv"]),
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
    query("action").optional().isString(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { format = "json", startDate, endDate, action } = req.query;

      const filters = {
        startDate,
        endDate,
        action,
        limit: 10000, // Large limit for export
      };

      const auditData = await AuditService.getAuditTrail(filters);

      if (format === "csv") {
        // Convert to CSV format
        const csvHeaders = [
          "Timestamp",
          "Action",
          "User",
          "Target User",
          "Resource",
          "IP Address",
          "Details",
        ];
        const csvRows = auditData.map((entry) => [
          entry.createdAt,
          entry.action,
          entry.userId?.name || entry.userId,
          entry.targetUserId?.name || entry.targetUserId || "",
          entry.resource || "",
          entry.ipAddress || "",
          JSON.stringify(entry.details || {}),
        ]);

        const csvContent = [csvHeaders, ...csvRows]
          .map((row) => row.map((field) => `"${field}"`).join(","))
          .join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="audit-log-${
            new Date().toISOString().split("T")[0]
          }.csv"`
        );
        res.send(csvContent);
      } else {
        res.setHeader("Content-Type", "application/json");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="audit-log-${
            new Date().toISOString().split("T")[0]
          }.json"`
        );
        res.json({
          exportDate: new Date(),
          filters,
          totalRecords: auditData.length,
          data: auditData,
        });
      }
    } catch (err) {
      next(err);
    }
  }
);

// Get security threat summary
router.get(
  "/security-summary",
  [
    query("startDate").optional().isISO8601(),
    query("endDate").optional().isISO8601(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const filters = {
        startDate: req.query.startDate,
        endDate: req.query.endDate,
      };

      const summary = await AuditService.getSecurityThreatSummary(filters);
      res.json(summary);
    } catch (err) {
      next(err);
    }
  }
);

// Get suspicious activities
router.get("/suspicious-activities", async (req, res, next) => {
  try {
    const suspiciousActivities = await AuditService.getAuditTrail({
      action: "suspicious_activity",
      limit: 100,
    });
    res.json(suspiciousActivities);
  } catch (err) {
    next(err);
  }
});

// Get role escalation attempts
router.get("/role-escalation-attempts", async (req, res, next) => {
  try {
    const escalationAttempts = await AuditService.getAuditTrail({
      action: "role_escalation_attempt",
      limit: 100,
    });
    res.json(escalationAttempts);
  } catch (err) {
    next(err);
  }
});

// Get account lockout history
router.get("/account-lockouts", async (req, res, next) => {
  try {
    const [lockouts, unlocks] = await Promise.all([
      AuditService.getAuditTrail({ action: "account_locked", limit: 100 }),
      AuditService.getAuditTrail({ action: "account_unlocked", limit: 100 }),
    ]);

    res.json({
      lockouts,
      unlocks,
      summary: {
        totalLockouts: lockouts.length,
        totalUnlocks: unlocks.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Get unusual access patterns
router.get("/unusual-access-patterns", async (req, res, next) => {
  try {
    const patterns = await AuditService.getAuditTrail({
      action: "unusual_access_pattern",
      limit: 100,
    });
    res.json(patterns);
  } catch (err) {
    next(err);
  }
});

// Trigger security threat detection (manual)
router.post(
  "/detect-threats",
  [query("userId").optional().isMongoId()],
  validate,
  async (req, res, next) => {
    try {
      const userId = req.query.userId || req.user.id;
      await AuditService.detectSecurityThreats(userId, req);
      res.json({ message: "Security threat detection completed" });
    } catch (err) {
      next(err);
    }
  }
);

// Get locked accounts
router.get("/locked-accounts", async (req, res, next) => {
  try {
    const { getLockedAccounts } = require("../middleware/securityMonitoring");
    const lockedAccounts = await getLockedAccounts();
    res.json(lockedAccounts);
  } catch (err) {
    next(err);
  }
});

// Unlock user account
router.post(
  "/unlock-account/:userId",
  [param("userId").isMongoId()],
  validate,
  async (req, res, next) => {
    try {
      const { unlockAccount } = require("../middleware/securityMonitoring");
      const result = await unlockAccount(req.params.userId, req.user.id, req);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

// Get real-time security alerts
router.get(
  "/security-alerts-realtime",
  [query("timeWindow").optional().isInt({ min: 1, max: 168 }).toInt()],
  validate,
  async (req, res, next) => {
    try {
      const { getSecurityAlerts } = require("../middleware/securityMonitoring");
      const timeWindow = req.query.timeWindow || 24; // Default 24 hours
      const alerts = await getSecurityAlerts(timeWindow);
      res.json(alerts);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
