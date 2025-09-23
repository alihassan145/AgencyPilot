const { AuditService } = require("../services/audit.service");
const { User } = require("../models/User");
const {
  SecurityNotificationService,
} = require("../services/securityNotification.service");

// Security thresholds and configuration
const SECURITY_CONFIG = {
  MAX_FAILED_LOGINS: 5,
  FAILED_LOGIN_WINDOW: 15 * 60 * 1000, // 15 minutes
  MAX_ACCESS_ATTEMPTS: 10,
  ACCESS_ATTEMPT_WINDOW: 5 * 60 * 1000, // 5 minutes
  LOCKOUT_DURATION: 30 * 60 * 1000, // 30 minutes
  MAX_ROLE_ESCALATION_ATTEMPTS: 3,
  ROLE_ESCALATION_WINDOW: 60 * 60 * 1000, // 1 hour
  SUSPICIOUS_IP_THRESHOLD: 3, // Different IPs for same user in short time
  IP_CHANGE_WINDOW: 10 * 60 * 1000, // 10 minutes
};

/**
 * Track failed login attempts and implement account lockout
 */
const trackFailedLogin = async (email, req) => {
  try {
    const now = new Date();
    const windowStart = new Date(
      now.getTime() - SECURITY_CONFIG.FAILED_LOGIN_WINDOW
    );

    // Count recent failed attempts from this IP
    const recentFailures = await AuditService.getAuditTrail({
      action: "login_failed",
      startDate: windowStart.toISOString(),
      endDate: now.toISOString(),
      limit: 100,
    });

    const ipFailures = recentFailures.filter(
      (log) => log.ipAddress === req.ip && log.details?.email === email
    );

    // Log the current failed attempt
    await AuditService.logLoginFailed(email, req);

    // Check if we need to lock the account
    if (ipFailures.length >= SECURITY_CONFIG.MAX_FAILED_LOGINS - 1) {
      const user = await User.findOne({ email });
      if (user && !user.isLocked) {
        // Lock the account
        user.isLocked = true;
        user.lockoutExpires = new Date(
          now.getTime() + SECURITY_CONFIG.LOCKOUT_DURATION
        );
        await user.save();

        // Log the lockout
        await AuditService.logAccountLocked(
          user._id,
          `Too many failed login attempts (${ipFailures.length + 1})`,
          "system",
          req
        );

        // Log multiple failed logins security event
        await AuditService.logMultipleFailedLogins(
          email,
          ipFailures.length + 1,
          "15 minutes",
          req
        );

        // Send security alert for account lockout
        await SecurityNotificationService.sendSecurityAlert(
          "account_locked",
          {
            userEmail: email,
            reason: `${ipFailures.length + 1} failed login attempts`,
            ipAddress: req.ip,
            userId: user._id,
          },
          "high"
        );

        return {
          locked: true,
          message: `Account locked due to ${
            ipFailures.length + 1
          } failed login attempts. Try again in 30 minutes.`,
        };
      }
    }

    return {
      locked: false,
      attemptsRemaining:
        SECURITY_CONFIG.MAX_FAILED_LOGINS - ipFailures.length - 1,
    };
  } catch (error) {
    console.error("Failed to track login attempt:", error);
    return { locked: false, attemptsRemaining: 0 };
  }
};

/**
 * Check if account is currently locked
 */
const checkAccountLockout = async (email) => {
  try {
    const user = await User.findOne({ email });
    if (!user) return { locked: false };

    if (user.isLocked) {
      const now = new Date();

      // Check if lockout has expired
      if (user.lockoutExpires && now > user.lockoutExpires) {
        user.isLocked = false;
        user.lockoutExpires = null;
        await user.save();

        // Log account unlock
        await AuditService.logAccountUnlocked(user._id, "system");

        return { locked: false };
      }

      return {
        locked: true,
        expiresAt: user.lockoutExpires,
        message: `Account is locked until ${user.lockoutExpires?.toLocaleString()}`,
      };
    }

    return { locked: false };
  } catch (error) {
    console.error("Failed to check account lockout:", error);
    return { locked: false };
  }
};

/**
 * Monitor for suspicious access patterns
 */
const monitorAccessPatterns = async (userId, req) => {
  try {
    const now = new Date();
    const windowStart = new Date(
      now.getTime() - SECURITY_CONFIG.ACCESS_ATTEMPT_WINDOW
    );

    // Get recent access attempts for this user
    const recentAccess = await AuditService.getAuditTrail({
      userId,
      startDate: windowStart.toISOString(),
      endDate: now.toISOString(),
      limit: 50,
    });

    // Check for rapid successive attempts
    if (recentAccess.length > SECURITY_CONFIG.MAX_ACCESS_ATTEMPTS) {
      await AuditService.logSuspiciousActivity(
        userId,
        "rapid_access_attempts",
        {
          attemptCount: recentAccess.length,
          timeWindow: "5 minutes",
          ipAddress: req.ip,
        },
        req
      );
    }

    // Check for multiple IP addresses
    const ipWindowStart = new Date(
      now.getTime() - SECURITY_CONFIG.IP_CHANGE_WINDOW
    );
    const recentIPs = await AuditService.getAuditTrail({
      userId,
      startDate: ipWindowStart.toISOString(),
      endDate: now.toISOString(),
      limit: 20,
    });

    const uniqueIPs = [
      ...new Set(recentIPs.map((log) => log.ipAddress).filter((ip) => ip)),
    ];

    if (uniqueIPs.length >= SECURITY_CONFIG.SUSPICIOUS_IP_THRESHOLD) {
      await AuditService.logUnusualAccessPattern(
        userId,
        "multiple_ip_addresses",
        {
          ipCount: uniqueIPs.length,
          ipAddresses: uniqueIPs,
          timeWindow: "10 minutes",
        },
        req
      );
    }
  } catch (error) {
    console.error("Failed to monitor access patterns:", error);
  }
};

/**
 * Monitor for role escalation attempts
 */
const monitorRoleEscalation = async (
  userId,
  attemptedPermission,
  currentRole,
  req
) => {
  try {
    const now = new Date();
    const windowStart = new Date(
      now.getTime() - SECURITY_CONFIG.ROLE_ESCALATION_WINDOW
    );

    // Check for admin-level permission attempts by non-admin users
    const isEscalationAttempt =
      currentRole !== "admin" &&
      (attemptedPermission.includes("admin") ||
        attemptedPermission.includes("manage") ||
        attemptedPermission.includes("delete") ||
        attemptedPermission.includes("all"));

    if (isEscalationAttempt) {
      // Count recent escalation attempts
      const recentEscalations = await AuditService.getAuditTrail({
        userId,
        action: "role_escalation_attempt",
        startDate: windowStart.toISOString(),
        endDate: now.toISOString(),
        limit: 10,
      });

      // Log the escalation attempt
      await AuditService.logRoleEscalationAttempt(
        userId,
        "admin", // attempted role
        currentRole,
        req
      );

      // If too many attempts, lock the account
      if (
        recentEscalations.length >=
        SECURITY_CONFIG.MAX_ROLE_ESCALATION_ATTEMPTS - 1
      ) {
        const user = await User.findById(userId);
        if (user && !user.isLocked) {
          user.isLocked = true;
          user.lockoutExpires = new Date(
            now.getTime() + SECURITY_CONFIG.LOCKOUT_DURATION
          );
          await user.save();

          await AuditService.logAccountLocked(
            userId,
            `Multiple role escalation attempts (${
              recentEscalations.length + 1
            })`,
            "system",
            req
          );

          // Send critical security alert
          await SecurityNotificationService.sendSecurityAlert(
            "role_escalation_attempt",
            {
              userId,
              userName: user.name,
              userEmail: user.email,
              attemptedRole: "admin",
              currentRole,
              attemptCount: recentEscalations.length + 1,
              ipAddress: req.ip,
            },
            "critical"
          );
        }
      }
    }
  } catch (error) {
    console.error("Failed to monitor role escalation:", error);
  }
};

/**
 * Security monitoring middleware
 */
const securityMonitoring = async (req, res, next) => {
  try {
    // Skip monitoring for certain routes
    const skipRoutes = ["/api/auth/logout", "/api/health"];
    if (skipRoutes.some((route) => req.path.startsWith(route))) {
      return next();
    }

    // Monitor authenticated users
    if (req.user) {
      await monitorAccessPatterns(req.user.id, req);
    }

    next();
  } catch (error) {
    console.error("Security monitoring error:", error);
    next(); // Don't block the request on monitoring errors
  }
};

/**
 * Get security alerts for dashboard
 */
const getSecurityAlerts = async (timeWindow = 24) => {
  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() - timeWindow * 60 * 60 * 1000);

    const [
      failedLogins,
      suspiciousActivities,
      roleEscalations,
      accountLockouts,
      unusualPatterns,
    ] = await Promise.all([
      AuditService.getAuditTrail({
        action: "login_failed",
        startDate: windowStart.toISOString(),
        limit: 50,
      }),
      AuditService.getAuditTrail({
        action: "suspicious_activity",
        startDate: windowStart.toISOString(),
        limit: 50,
      }),
      AuditService.getAuditTrail({
        action: "role_escalation_attempt",
        startDate: windowStart.toISOString(),
        limit: 50,
      }),
      AuditService.getAuditTrail({
        action: "account_locked",
        startDate: windowStart.toISOString(),
        limit: 50,
      }),
      AuditService.getAuditTrail({
        action: "unusual_access_pattern",
        startDate: windowStart.toISOString(),
        limit: 50,
      }),
    ]);

    const alerts = [];

    // Process failed logins
    const failedLoginsByIP = {};
    failedLogins.forEach((log) => {
      const ip = log.ipAddress || "unknown";
      failedLoginsByIP[ip] = (failedLoginsByIP[ip] || 0) + 1;
    });

    Object.entries(failedLoginsByIP).forEach(([ip, count]) => {
      if (count >= 3) {
        alerts.push({
          id: `failed-login-${ip}`,
          type: "failed_login_cluster",
          severity: count >= 10 ? "critical" : count >= 5 ? "high" : "medium",
          timestamp: new Date(),
          message: `${count} failed login attempts from IP ${ip}`,
          details: { ipAddress: ip, attemptCount: count },
        });
      }
    });

    // Process suspicious activities
    suspiciousActivities.forEach((log) => {
      alerts.push({
        id: log._id,
        type: "suspicious_activity",
        severity: "high",
        timestamp: log.createdAt,
        message: `Suspicious activity: ${log.details?.activityType}`,
        details: log.details,
        userId: log.userId,
        ipAddress: log.ipAddress,
      });
    });

    // Process role escalation attempts
    roleEscalations.forEach((log) => {
      alerts.push({
        id: log._id,
        type: "role_escalation",
        severity: "critical",
        timestamp: log.createdAt,
        message: `Role escalation attempt: ${log.oldValue} → ${log.newValue}`,
        details: log.details,
        userId: log.userId,
        ipAddress: log.ipAddress,
      });
    });

    // Process account lockouts
    accountLockouts.forEach((log) => {
      alerts.push({
        id: log._id,
        type: "account_lockout",
        severity: "high",
        timestamp: log.createdAt,
        message: `Account locked: ${log.details?.reason}`,
        details: log.details,
        userId: log.userId,
        targetUserId: log.targetUserId,
        ipAddress: log.ipAddress,
      });
    });

    // Process unusual access patterns
    unusualPatterns.forEach((log) => {
      alerts.push({
        id: log._id,
        type: "unusual_pattern",
        severity: "medium",
        timestamp: log.createdAt,
        message: `Unusual access pattern: ${log.details?.patternType}`,
        details: log.details,
        userId: log.userId,
        ipAddress: log.ipAddress,
      });
    });

    // Sort by timestamp (newest first)
    alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return {
      alerts: alerts.slice(0, 100), // Limit to 100 most recent
      summary: {
        total: alerts.length,
        critical: alerts.filter((a) => a.severity === "critical").length,
        high: alerts.filter((a) => a.severity === "high").length,
        medium: alerts.filter((a) => a.severity === "medium").length,
        low: alerts.filter((a) => a.severity === "low").length,
      },
    };
  } catch (error) {
    console.error("Failed to get security alerts:", error);
    return {
      alerts: [],
      summary: { total: 0, critical: 0, high: 0, medium: 0, low: 0 },
    };
  }
};

/**
 * Unlock user account (admin function)
 */
const unlockAccount = async (userId, adminId, req) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    if (user.isLocked) {
      user.isLocked = false;
      user.lockoutExpires = null;
      await user.save();

      await AuditService.logAccountUnlocked(userId, adminId, req);

      return { success: true, message: "Account unlocked successfully" };
    }

    return { success: false, message: "Account is not locked" };
  } catch (error) {
    console.error("Failed to unlock account:", error);
    throw error;
  }
};

/**
 * Get locked accounts
 */
const getLockedAccounts = async () => {
  try {
    const lockedUsers = await User.find({
      isLocked: true,
      lockoutExpires: { $gt: new Date() },
    }).select("name email isLocked lockoutExpires createdAt");

    return lockedUsers;
  } catch (error) {
    console.error("Failed to get locked accounts:", error);
    return [];
  }
};

module.exports = {
  trackFailedLogin,
  checkAccountLockout,
  monitorAccessPatterns,
  monitorRoleEscalation,
  securityMonitoring,
  getSecurityAlerts,
  unlockAccount,
  getLockedAccounts,
  SECURITY_CONFIG,
};
