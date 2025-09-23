const { User } = require("../models/User");
const { AuditService } = require("./audit.service");

class SecurityNotificationService {
  /**
   * Send security alert to administrators
   * @param {string} alertType - Type of security alert
   * @param {Object} alertData - Alert data
   * @param {string} severity - Alert severity (low, medium, high, critical)
   */
  static async sendSecurityAlert(alertType, alertData, severity = "medium") {
    try {
      // Get all admin users
      const adminUsers = await User.find({ role: "admin", isActive: true });

      const alertMessage = this.formatAlertMessage(
        alertType,
        alertData,
        severity
      );

      // In a real application, you would send emails, push notifications, etc.
      // For now, we'll log the alert and store it for the notification system
      console.log(
        `SECURITY ALERT [${severity.toUpperCase()}]: ${alertMessage}`
      );

      // Store notification for each admin (if you have a notification system)
      for (const admin of adminUsers) {
        // This would integrate with your notification system
        // await NotificationService.create({
        //   userId: admin._id,
        //   type: 'security_alert',
        //   title: `Security Alert: ${alertType}`,
        //   message: alertMessage,
        //   severity,
        //   data: alertData
        // });
      }

      return { success: true, notifiedUsers: adminUsers.length };
    } catch (error) {
      console.error("Failed to send security alert:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Format alert message based on type and data
   * @param {string} alertType - Type of alert
   * @param {Object} alertData - Alert data
   * @param {string} severity - Alert severity
   * @returns {string} Formatted message
   */
  static formatAlertMessage(alertType, alertData, severity) {
    const timestamp = new Date().toLocaleString();

    switch (alertType) {
      case "account_locked":
        return `Account locked: ${
          alertData.userEmail || "Unknown user"
        } due to ${alertData.reason}. IP: ${alertData.ipAddress || "Unknown"}`;

      case "multiple_failed_logins":
        return `Multiple failed login attempts detected: ${alertData.attemptCount} attempts for ${alertData.email} from IP ${alertData.ipAddress}`;

      case "role_escalation_attempt":
        return `Role escalation attempt: User ${
          alertData.userName || alertData.userId
        } attempted to access ${alertData.attemptedRole} permissions from ${
          alertData.currentRole
        }`;

      case "suspicious_activity":
        return `Suspicious activity detected: ${
          alertData.activityType
        } by user ${
          alertData.userName || alertData.userId
        }. Details: ${JSON.stringify(alertData.details)}`;

      case "unusual_access_pattern":
        return `Unusual access pattern: ${
          alertData.patternType
        } detected for user ${alertData.userName || alertData.userId}`;

      case "brute_force_attack":
        return `Potential brute force attack: ${alertData.attemptCount} failed attempts from IP ${alertData.ipAddress} in ${alertData.timeWindow}`;

      default:
        return `Security event: ${alertType} - ${JSON.stringify(alertData)}`;
    }
  }

  /**
   * Check for critical security events and send immediate alerts
   */
  static async monitorCriticalEvents() {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      // Check for multiple account lockouts (potential attack)
      const recentLockouts = await AuditService.getAuditTrail({
        action: "account_locked",
        startDate: oneHourAgo.toISOString(),
        limit: 100,
      });

      if (recentLockouts.length >= 5) {
        await this.sendSecurityAlert(
          "multiple_account_lockouts",
          {
            lockoutCount: recentLockouts.length,
            timeWindow: "1 hour",
            affectedUsers: recentLockouts
              .map((log) => log.targetUserId)
              .filter(Boolean),
          },
          "critical"
        );
      }

      // Check for multiple role escalation attempts
      const recentEscalations = await AuditService.getAuditTrail({
        action: "role_escalation_attempt",
        startDate: oneHourAgo.toISOString(),
        limit: 100,
      });

      if (recentEscalations.length >= 3) {
        await this.sendSecurityAlert(
          "multiple_escalation_attempts",
          {
            attemptCount: recentEscalations.length,
            timeWindow: "1 hour",
            users: [
              ...new Set(
                recentEscalations.map((log) => log.userId).filter(Boolean)
              ),
            ],
          },
          "critical"
        );
      }

      // Check for failed logins from same IP
      const recentFailedLogins = await AuditService.getAuditTrail({
        action: "login_failed",
        startDate: oneHourAgo.toISOString(),
        limit: 200,
      });

      const ipFailureCounts = {};
      recentFailedLogins.forEach((log) => {
        const ip = log.ipAddress;
        if (ip) {
          ipFailureCounts[ip] = (ipFailureCounts[ip] || 0) + 1;
        }
      });

      // Alert on IPs with many failed attempts
      Object.entries(ipFailureCounts).forEach(async ([ip, count]) => {
        if (count >= 10) {
          await this.sendSecurityAlert(
            "brute_force_attack",
            {
              ipAddress: ip,
              attemptCount: count,
              timeWindow: "1 hour",
            },
            count >= 20 ? "critical" : "high"
          );
        }
      });
    } catch (error) {
      console.error("Failed to monitor critical events:", error);
    }
  }

  /**
   * Generate security summary report
   * @param {number} hours - Number of hours to look back
   * @returns {Object} Security summary
   */
  static async generateSecuritySummary(hours = 24) {
    try {
      const now = new Date();
      const startTime = new Date(now.getTime() - hours * 60 * 60 * 1000);

      const [
        failedLogins,
        accountLockouts,
        roleEscalations,
        suspiciousActivities,
        accessAttempts,
      ] = await Promise.all([
        AuditService.getAuditTrail({
          action: "login_failed",
          startDate: startTime.toISOString(),
          limit: 1000,
        }),
        AuditService.getAuditTrail({
          action: "account_locked",
          startDate: startTime.toISOString(),
          limit: 100,
        }),
        AuditService.getAuditTrail({
          action: "role_escalation_attempt",
          startDate: startTime.toISOString(),
          limit: 100,
        }),
        AuditService.getAuditTrail({
          action: "suspicious_activity",
          startDate: startTime.toISOString(),
          limit: 100,
        }),
        AuditService.getAuditTrail({
          action: "access_attempt",
          startDate: startTime.toISOString(),
          limit: 1000,
        }),
      ]);

      // Analyze failed logins by IP
      const ipAnalysis = {};
      failedLogins.forEach((log) => {
        const ip = log.ipAddress || "unknown";
        if (!ipAnalysis[ip]) {
          ipAnalysis[ip] = { count: 0, emails: new Set() };
        }
        ipAnalysis[ip].count++;
        if (log.details?.email) {
          ipAnalysis[ip].emails.add(log.details.email);
        }
      });

      const suspiciousIPs = Object.entries(ipAnalysis)
        .filter(([ip, data]) => data.count >= 5)
        .map(([ip, data]) => ({
          ip,
          failedAttempts: data.count,
          targetedEmails: Array.from(data.emails),
        }));

      return {
        timeWindow: `${hours} hours`,
        summary: {
          totalFailedLogins: failedLogins.length,
          accountLockouts: accountLockouts.length,
          roleEscalationAttempts: roleEscalations.length,
          suspiciousActivities: suspiciousActivities.length,
          deniedAccessAttempts: accessAttempts.filter((log) => !log.granted)
            .length,
        },
        suspiciousIPs,
        recentLockouts: accountLockouts.map((log) => ({
          userId: log.targetUserId,
          reason: log.details?.reason,
          timestamp: log.createdAt,
          ip: log.ipAddress,
        })),
        escalationAttempts: roleEscalations.map((log) => ({
          userId: log.userId,
          attemptedRole: log.newValue,
          currentRole: log.oldValue,
          timestamp: log.createdAt,
          ip: log.ipAddress,
        })),
      };
    } catch (error) {
      console.error("Failed to generate security summary:", error);
      return null;
    }
  }
}

module.exports = { SecurityNotificationService };
