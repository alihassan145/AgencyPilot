const { AuditLog } = require("../models/AuditLog");

class AuditService {
  /**
   * Log role changes
   * @param {string} userId - User whose role is being changed
   * @param {string} oldRole - Previous role
   * @param {string} newRole - New role
   * @param {string} changedBy - User making the change
   * @param {Object} req - Express request object for IP/User-Agent
   */
  static async logRoleChange(userId, oldRole, newRole, changedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "role_change",
        userId: changedBy,
        targetUserId: userId,
        oldValue: oldRole,
        newValue: newRole,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Role changed from ${oldRole} to ${newRole}`,
        },
      });
    } catch (error) {
      console.error("Failed to log role change:", error);
    }
  }

  /**
   * Log permission changes
   * @param {string} roleName - Role being modified
   * @param {Object} changes - Permission changes
   * @param {string} changedBy - User making the change
   * @param {Object} req - Express request object
   */
  static async logPermissionChange(roleName, changes, changedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "permission_update",
        userId: changedBy,
        roleName,
        oldValue: changes.old || {},
        newValue: changes.new || {},
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          changesCount: Object.keys(changes.new || {}).length,
          description: `Permissions updated for role ${roleName}`,
        },
      });
    } catch (error) {
      console.error("Failed to log permission change:", error);
    }
  }

  /**
   * Log access attempts
   * @param {string} userId - User attempting access
   * @param {string} resource - Resource being accessed
   * @param {string} permission - Permission being checked
   * @param {boolean} granted - Whether access was granted
   * @param {Object} req - Express request object
   */
  static async logAccessAttempt(
    userId,
    resource,
    permission,
    granted,
    req = {}
  ) {
    try {
      // Only log denied access attempts to avoid spam
      if (!granted) {
        await AuditLog.create({
          action: "access_attempt",
          userId,
          resource,
          permission,
          granted,
          ipAddress: req.ip || req.connection?.remoteAddress,
          userAgent: req.get?.("User-Agent"),
          details: {
            timestamp: new Date(),
            url: req.originalUrl,
            method: req.method,
            description: `Access ${
              granted ? "granted" : "denied"
            } for ${permission} on ${resource}`,
          },
        });
      }
    } catch (error) {
      console.error("Failed to log access attempt:", error);
    }
  }

  /**
   * Log user creation
   * @param {string} newUserId - ID of created user
   * @param {Object} userData - User data
   * @param {string} createdBy - User who created the account
   * @param {Object} req - Express request object
   */
  static async logUserCreated(newUserId, userData, createdBy, req = {}) {
    try {
      await AuditLog.create({
        action: "user_created",
        userId: createdBy,
        targetUserId: newUserId,
        newValue: {
          name: userData.name,
          email: userData.email,
          role: userData.role,
          department: userData.department,
        },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `User ${userData.name} (${userData.email}) created with role ${userData.role}`,
        },
      });
    } catch (error) {
      console.error("Failed to log user creation:", error);
    }
  }

  /**
   * Log successful login
   * @param {string} userId - User who logged in
   * @param {Object} req - Express request object
   */
  static async logLoginSuccess(userId, req = {}) {
    try {
      await AuditLog.create({
        action: "login_success",
        userId,
        granted: true,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: "Successful login",
        },
      });
    } catch (error) {
      console.error("Failed to log login success:", error);
    }
  }

  /**
   * Log failed login attempt
   * @param {string} email - Email used in failed attempt
   * @param {Object} req - Express request object
   */
  static async logLoginFailed(email, req = {}) {
    try {
      await AuditLog.create({
        action: "login_failed",
        granted: false,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          email,
          description: `Failed login attempt for ${email}`,
        },
      });
    } catch (error) {
      console.error("Failed to log login failure:", error);
    }
  }

  /**
   * Log password change
   * @param {string} userId - User who changed password
   * @param {Object} req - Express request object
   * @param {Object} options - Additional options (e.g., forced change)
   */
  static async logPasswordChange(userId, req = {}, options = {}) {
    try {
      await AuditLog.create({
        action: "password_changed",
        userId,
        granted: true,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          forced: options.forced || false,
          description: options.forced
            ? "Password changed (forced change)"
            : "Password changed successfully",
        },
      });
    } catch (error) {
      console.error("Failed to log password change:", error);
    }
  }

  /**
   * Log profile update
   * @param {string} userId - User who updated their profile
   * @param {Object} updates - Fields that were updated
   * @param {Object} req - Express request object
   */
  static async logProfileUpdate(userId, updates, req = {}) {
    try {
      await AuditLog.create({
        action: "profile_updated",
        userId,
        granted: true,
        newValue: updates,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          updatedFields: Object.keys(updates),
          description: "Profile updated successfully",
        },
      });
    } catch (error) {
      console.error("Failed to log profile update:", error);
    }
  }

  /**
   * Log role creation
   * @param {string} roleName - Name of created role
   * @param {Object} permissions - Role permissions
   * @param {string} createdBy - User who created the role
   * @param {Object} req - Express request object
   */
  static async logRoleCreated(roleName, permissions, createdBy, req = {}) {
    try {
      await AuditLog.create({
        action: "role_created",
        userId: createdBy,
        roleName,
        newValue: permissions,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          permissionCount: Object.values(permissions).filter((p) => p === true)
            .length,
          description: `Role ${roleName} created`,
        },
      });
    } catch (error) {
      console.error("Failed to log role creation:", error);
    }
  }

  /**
   * Log role deletion
   * @param {string} roleName - Name of deleted role
   * @param {string} deletedBy - User who deleted the role
   * @param {Object} req - Express request object
   */
  static async logRoleDeletion(roleName, deletedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "role_deleted",
        userId: deletedBy,
        roleName,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Role ${roleName} deleted`,
        },
      });
    } catch (error) {
      console.error("Failed to log role deletion:", error);
    }
  }

  /**
   * Log user deletion
   * @param {string} deletedUserId - ID of deleted user
   * @param {Object} userData - User data
   * @param {string} deletedBy - User who deleted the account
   * @param {Object} req - Express request object
   */
  static async logUserDeletion(deletedUserId, userData, deletedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "user_deleted",
        userId: deletedBy,
        targetUserId: deletedUserId,
        oldValue: {
          name: userData.name,
          email: userData.email,
          role: userData.role,
        },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `User ${userData.name} (${userData.email}) deleted`,
        },
      });
    } catch (error) {
      console.error("Failed to log user deletion:", error);
    }
  }

  /**
   * Log password reset
   * @param {string} targetUserId - User whose password was reset
   * @param {string} resetBy - User who reset the password
   * @param {Object} req - Express request object
   */
  static async logPasswordReset(targetUserId, resetBy, req = {}) {
    try {
      await AuditLog.create({
        action: "password_reset",
        userId: resetBy,
        targetUserId: targetUserId,
        granted: true,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: "Password reset by administrator",
        },
      });
    } catch (error) {
      console.error("Failed to log password reset:", error);
    }
  }

  /**
   * Log department creation
   * @param {string} departmentId - ID of created department
   * @param {string} departmentName - Name of department
   * @param {string} createdBy - User who created the department
   * @param {Object} req - Express request object
   */
  static async logDepartmentCreated(
    departmentId,
    departmentName,
    createdBy,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "department_created",
        userId: createdBy,
        resource: "department",
        newValue: { id: departmentId, name: departmentName },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Department ${departmentName} created`,
        },
      });
    } catch (error) {
      console.error("Failed to log department creation:", error);
    }
  }

  /**
   * Log department update
   * @param {string} departmentId - ID of updated department
   * @param {Object} oldValues - Previous values
   * @param {Object} newValues - New values
   * @param {string} updatedBy - User who updated the department
   * @param {Object} req - Express request object
   */
  static async logDepartmentUpdated(
    departmentId,
    oldValues,
    newValues,
    updatedBy,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "department_updated",
        userId: updatedBy,
        resource: "department",
        oldValue: oldValues,
        newValue: newValues,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          departmentId,
          description: `Department updated`,
        },
      });
    } catch (error) {
      console.error("Failed to log department update:", error);
    }
  }

  /**
   * Log department deletion
   * @param {string} departmentId - ID of deleted department
   * @param {string} departmentName - Name of department
   * @param {string} deletedBy - User who deleted the department
   * @param {Object} req - Express request object
   */
  static async logDepartmentDeleted(
    departmentId,
    departmentName,
    deletedBy,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "department_deleted",
        userId: deletedBy,
        resource: "department",
        oldValue: { id: departmentId, name: departmentName },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Department ${departmentName} deleted`,
        },
      });
    } catch (error) {
      console.error("Failed to log department deletion:", error);
    }
  }

  /**
   * Log department assignment
   * @param {string} userId - User being assigned
   * @param {string} oldDepartmentId - Previous department ID
   * @param {string} newDepartmentId - New department ID
   * @param {string} assignedBy - User making the assignment
   * @param {Object} req - Express request object
   */
  static async logDepartmentAssignment(
    userId,
    oldDepartmentId,
    newDepartmentId,
    assignedBy,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "department_assignment",
        userId: assignedBy,
        targetUserId: userId,
        resource: "department",
        oldValue: { departmentId: oldDepartmentId },
        newValue: { departmentId: newDepartmentId },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `User department assignment changed`,
        },
      });
    } catch (error) {
      console.error("Failed to log department assignment:", error);
    }
  }

  /**
   * Log team assignment
   * @param {string} userId - User being assigned to team
   * @param {string} managerId - Manager user is assigned to
   * @param {string} assignedBy - User making the assignment
   * @param {Object} req - Express request object
   */
  static async logTeamAssignment(userId, managerId, assignedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "team_assignment",
        userId: assignedBy,
        targetUserId: userId,
        resource: "team",
        newValue: { managerId },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `User assigned to manager's team`,
        },
      });
    } catch (error) {
      console.error("Failed to log team assignment:", error);
    }
  }

  /**
   * Log team removal
   * @param {string} userId - User being removed from team
   * @param {string} managerId - Manager user is removed from
   * @param {string} removedBy - User making the removal
   * @param {Object} req - Express request object
   */
  static async logTeamRemoval(userId, managerId, removedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "team_removal",
        userId: removedBy,
        targetUserId: userId,
        resource: "team",
        oldValue: { managerId },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `User removed from manager's team`,
        },
      });
    } catch (error) {
      console.error("Failed to log team removal:", error);
    }
  }

  /**
   * Get audit trail with filtering
   * @param {Object} filters - Filter options
   * @returns {Promise<Array>} Audit log entries
   */
  static async getAuditTrail(filters = {}) {
    try {
      const {
        userId,
        targetUserId,
        action,
        startDate,
        endDate,
        limit = 100,
        skip = 0,
      } = filters;

      const query = {};

      if (userId) query.userId = userId;
      if (targetUserId) query.targetUserId = targetUserId;
      if (action) query.action = action;

      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
      }

      return await AuditLog.find(query)
        .populate("userId", "name email role")
        .populate("targetUserId", "name email role")
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .lean();
    } catch (error) {
      console.error("Failed to get audit trail:", error);
      return [];
    }
  }

  /**
   * Log task creation
   * @param {string} userId - User who created the task
   * @param {string} taskId - ID of created task
   * @param {Object} req - Express request object
   */
  static async logTaskCreation(userId, taskId, req = {}) {
    try {
      await AuditLog.create({
        action: "task_created",
        userId,
        resource: "task",
        newValue: { taskId },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: "Task created",
        },
      });
    } catch (error) {
      console.error("Failed to log task creation:", error);
    }
  }

  /**
   * Log task update with change history
   * @param {string} userId - User who updated the task
   * @param {string} taskId - ID of updated task
   * @param {Object} changes - Changes made to task
   * @param {Object} req - Express request object
   * @param {Object} originalValues - Original values before update
   */
  static async logTaskUpdate(
    userId,
    taskId,
    changes,
    req = {},
    originalValues = {}
  ) {
    try {
      // Create audit log entry
      await AuditLog.create({
        action: "task_updated",
        userId,
        resource: "task",
        oldValue: originalValues,
        newValue: { taskId, changes },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: "Task updated",
          changedFields: Object.keys(changes),
        },
      });

      // Update task change history directly in the task document
      const { Task } = require("../models/Task");
      const changeHistoryEntries = [];

      for (const [field, newValue] of Object.entries(changes)) {
        if (originalValues[field] !== newValue) {
          changeHistoryEntries.push({
            field,
            oldValue: originalValues[field],
            newValue,
            changedBy: userId,
            changedAt: new Date(),
            reason: req.body?.changeReason || "Task update",
          });
        }
      }

      if (changeHistoryEntries.length > 0) {
        await Task.findByIdAndUpdate(taskId, {
          $push: { changeHistory: { $each: changeHistoryEntries } },
        });
      }
    } catch (error) {
      console.error("Failed to log task update:", error);
    }
  }

  /**
   * Log task deletion
   * @param {string} userId - User who deleted the task
   * @param {string} taskId - ID of deleted task
   * @param {Object} req - Express request object
   */
  static async logTaskDeletion(userId, taskId, req = {}) {
    try {
      await AuditLog.create({
        action: "task_deleted",
        userId,
        resource: "task",
        oldValue: { taskId },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: "Task deleted",
        },
      });
    } catch (error) {
      console.error("Failed to log task deletion:", error);
    }
  }

  /**
   * Log task approval/rejection
   * @param {string} userId - User who approved/rejected the task
   * @param {string} taskId - ID of task being approved/rejected
   * @param {boolean} approved - Whether task was approved
   * @param {string} rejectionReason - Reason for rejection (if applicable)
   * @param {Object} req - Express request object
   */
  static async logTaskApproval(
    userId,
    taskId,
    approved,
    rejectionReason,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "task_approval",
        userId,
        resource: "task",
        granted: approved,
        newValue: {
          taskId,
          approved,
          rejectionReason: rejectionReason || null,
        },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Task ${approved ? "approved" : "rejected"}`,
        },
      });
    } catch (error) {
      console.error("Failed to log task approval:", error);
    }
  }

  /**
   * Log client access activity
   * @param {string} userId - Client user ID
   * @param {string} resource - Resource accessed
   * @param {string} action - Action performed
   * @param {Object} req - Express request object
   */
  static async logClientActivity(userId, resource, action, req = {}) {
    try {
      await AuditLog.create({
        action: "client_activity",
        userId,
        resource,
        permission: action,
        granted: true,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Client accessed ${resource} - ${action}`,
        },
      });
    } catch (error) {
      console.error("Failed to log client activity:", error);
    }
  }

  /**
   * Get audit statistics
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Audit statistics
   */
  static async getAuditStats(filters = {}) {
    try {
      const { startDate, endDate } = filters;
      const matchStage = {};

      if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) matchStage.createdAt.$lte = new Date(endDate);
      }

      const stats = await AuditLog.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: "$action",
            count: { $sum: 1 },
            lastOccurrence: { $max: "$createdAt" },
          },
        },
        { $sort: { count: -1 } },
      ]);

      const totalEvents = await AuditLog.countDocuments(matchStage);
      const failedAccess = await AuditLog.countDocuments({
        ...matchStage,
        action: "access_attempt",
        granted: false,
      });

      return {
        totalEvents,
        failedAccess,
        actionBreakdown: stats,
      };
    } catch (error) {
      console.error("Failed to get audit stats:", error);
      return { totalEvents: 0, failedAccess: 0, actionBreakdown: [] };
    }
  }

  /**
   * Log account lockout
   * @param {string} userId - User whose account was locked
   * @param {string} reason - Reason for lockout
   * @param {string} lockedBy - User who locked the account (or 'system')
   * @param {Object} req - Express request object
   */
  static async logAccountLocked(userId, reason, lockedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "account_locked",
        userId: lockedBy === "system" ? null : lockedBy,
        targetUserId: userId,
        granted: false,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          reason,
          lockedBy,
          description: `Account locked: ${reason}`,
        },
      });
    } catch (error) {
      console.error("Failed to log account lockout:", error);
    }
  }

  /**
   * Log account unlock
   * @param {string} userId - User whose account was unlocked
   * @param {string} unlockedBy - User who unlocked the account
   * @param {Object} req - Express request object
   */
  static async logAccountUnlocked(userId, unlockedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "account_unlocked",
        userId: unlockedBy,
        targetUserId: userId,
        granted: true,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: "Account unlocked by administrator",
        },
      });
    } catch (error) {
      console.error("Failed to log account unlock:", error);
    }
  }

  /**
   * Log suspicious activity
   * @param {string} userId - User involved in suspicious activity
   * @param {string} activityType - Type of suspicious activity
   * @param {Object} details - Activity details
   * @param {Object} req - Express request object
   */
  static async logSuspiciousActivity(userId, activityType, details, req = {}) {
    try {
      await AuditLog.create({
        action: "suspicious_activity",
        userId,
        granted: false,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          activityType,
          ...details,
          description: `Suspicious activity detected: ${activityType}`,
        },
      });
    } catch (error) {
      console.error("Failed to log suspicious activity:", error);
    }
  }

  /**
   * Log role escalation attempt
   * @param {string} userId - User attempting escalation
   * @param {string} attemptedRole - Role they tried to escalate to
   * @param {string} currentRole - Their current role
   * @param {Object} req - Express request object
   */
  static async logRoleEscalationAttempt(
    userId,
    attemptedRole,
    currentRole,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "role_escalation_attempt",
        userId,
        granted: false,
        oldValue: currentRole,
        newValue: attemptedRole,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Attempted role escalation from ${currentRole} to ${attemptedRole}`,
        },
      });
    } catch (error) {
      console.error("Failed to log role escalation attempt:", error);
    }
  }

  /**
   * Log multiple failed login attempts
   * @param {string} email - Email used in failed attempts
   * @param {number} attemptCount - Number of failed attempts
   * @param {string} timeWindow - Time window for attempts
   * @param {Object} req - Express request object
   */
  static async logMultipleFailedLogins(
    email,
    attemptCount,
    timeWindow,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "multiple_failed_logins",
        granted: false,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          email,
          attemptCount,
          timeWindow,
          description: `${attemptCount} failed login attempts for ${email} within ${timeWindow}`,
        },
      });
    } catch (error) {
      console.error("Failed to log multiple failed logins:", error);
    }
  }

  /**
   * Log unusual access pattern
   * @param {string} userId - User with unusual access pattern
   * @param {string} patternType - Type of unusual pattern
   * @param {Object} patternDetails - Details about the pattern
   * @param {Object} req - Express request object
   */
  static async logUnusualAccessPattern(
    userId,
    patternType,
    patternDetails,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "unusual_access_pattern",
        userId,
        granted: false,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          patternType,
          ...patternDetails,
          description: `Unusual access pattern detected: ${patternType}`,
        },
      });
    } catch (error) {
      console.error("Failed to log unusual access pattern:", error);
    }
  }

  /**
   * Log leave request actions
   * @param {string} action - Action performed (leave_request_submitted, leave_request_approved, etc.)
   * @param {string} userId - User performing the action
   * @param {string} leaveId - Leave request ID
   * @param {Object} details - Additional details
   * @param {Object} req - Express request object
   */
  static async logLeaveAction(action, userId, leaveId, details = {}, req = {}) {
    try {
      await AuditLog.create({
        action,
        userId,
        resource: "leave",
        newValue: { leaveId, ...details },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: this.getLeaveActionDescription(action, details),
          ...details,
        },
      });
    } catch (error) {
      console.error("Failed to log leave action:", error);
    }
  }

  /**
   * Get description for leave actions
   * @param {string} action - Action type
   * @param {Object} details - Action details
   * @returns {string} Description
   */
  static getLeaveActionDescription(action, details) {
    switch (action) {
      case "leave_request_submitted":
        return `Leave request submitted for ${details.totalDays} days (${details.leaveType})`;
      case "leave_request_approved":
        return `Leave request approved for ${details.totalDays} days`;
      case "leave_request_rejected":
        return `Leave request rejected: ${details.reason}`;
      case "leave_request_cancelled":
        return `Leave request cancelled (${details.totalDays} days)`;
      case "leave_request_updated":
        return `Leave request updated`;
      default:
        return `Leave action: ${action}`;
    }
  }

  /**
   * Detect and log security threats
   * @param {string} userId - User ID to check
   * @param {Object} req - Express request object
   */
  static async detectSecurityThreats(userId, req = {}) {
    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Check for multiple failed logins in the last hour
      const recentFailedLogins = await AuditLog.countDocuments({
        action: "login_failed",
        createdAt: { $gte: oneHourAgo },
        ipAddress: req.ip,
      });

      if (recentFailedLogins >= 5) {
        await this.logMultipleFailedLogins(
          req.body?.email || "unknown",
          recentFailedLogins,
          "1 hour",
          req
        );
      }

      // Check for unusual access patterns (multiple IPs for same user)
      if (userId) {
        const recentIPs = await AuditLog.distinct("ipAddress", {
          userId,
          createdAt: { $gte: oneDayAgo },
          ipAddress: { $ne: null },
        });

        if (recentIPs.length > 3) {
          await this.logUnusualAccessPattern(
            userId,
            "multiple_ip_addresses",
            {
              ipCount: recentIPs.length,
              ipAddresses: recentIPs,
            },
            req
          );
        }
      }

      // Check for rapid successive access attempts
      const recentAccess = await AuditLog.countDocuments({
        userId,
        createdAt: { $gte: new Date(now.getTime() - 5 * 60 * 1000) }, // 5 minutes
      });

      if (recentAccess > 50) {
        await this.logSuspiciousActivity(
          userId,
          "rapid_access_attempts",
          { attemptCount: recentAccess },
          req
        );
      }
    } catch (error) {
      console.error("Failed to detect security threats:", error);
    }
  }

  /**
   * Detect rapid access attempts
   */
  async detectRapidAccess(userId, req) {
    try {
      const recentAccess = await AuditLog.countDocuments({
        userId,
        action: "access_attempt",
        createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) }, // Last 5 minutes
      });

      if (recentAccess > 20) {
        await this.logSuspiciousActivity(
          userId,
          "rapid_access_attempts",
          {
            attemptCount: recentAccess,
            timeWindow: "5 minutes",
          },
          req
        );
      }
    } catch (error) {
      console.error("Failed to detect security threats:", error);
    }
  }

  /**
   * Get security threat summary
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Security threat summary
   */
  static async getSecurityThreatSummary(filters = {}) {
    try {
      const { startDate, endDate } = filters;
      const matchStage = {};

      if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) matchStage.createdAt.$lte = new Date(endDate);
      }

      const [
        failedLogins,
        suspiciousActivities,
        roleEscalationAttempts,
        multipleFailedLogins,
        unusualAccessPatterns,
        accountLockouts,
      ] = await Promise.all([
        AuditLog.countDocuments({ ...matchStage, action: "login_failed" }),
        AuditLog.countDocuments({
          ...matchStage,
          action: "suspicious_activity",
        }),
        AuditLog.countDocuments({
          ...matchStage,
          action: "role_escalation_attempt",
        }),
        AuditLog.countDocuments({
          ...matchStage,
          action: "multiple_failed_logins",
        }),
        AuditLog.countDocuments({
          ...matchStage,
          action: "unusual_access_pattern",
        }),
        AuditLog.countDocuments({ ...matchStage, action: "account_locked" }),
      ]);

      return {
        failedLogins,
        suspiciousActivities,
        roleEscalationAttempts,
        multipleFailedLogins,
        unusualAccessPatterns,
        accountLockouts,
        totalThreats:
          suspiciousActivities +
          roleEscalationAttempts +
          multipleFailedLogins +
          unusualAccessPatterns,
      };
    } catch (error) {
      console.error("Failed to get security threat summary:", error);
      return {
        failedLogins: 0,
        suspiciousActivities: 0,
        roleEscalationAttempts: 0,
        multipleFailedLogins: 0,
        unusualAccessPatterns: 0,
        accountLockouts: 0,
        totalThreats: 0,
      };
    }
  }

  /**
   * Log client creation
   * @param {string} clientId - ID of created client
   * @param {string} companyName - Name of client company
   * @param {string} createdBy - User who created the client
   * @param {Object} req - Express request object
   */
  static async logClientCreated(clientId, companyName, createdBy, req = {}) {
    try {
      await AuditLog.create({
        action: "client_created",
        userId: createdBy,
        resource: "client",
        newValue: { id: clientId, companyName },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Client ${companyName} created`,
        },
      });
    } catch (error) {
      console.error("Failed to log client creation:", error);
    }
  }

  /**
   * Log client update
   * @param {string} clientId - ID of updated client
   * @param {Object} oldValues - Previous values
   * @param {Object} newValues - New values
   * @param {string} updatedBy - User who updated the client
   * @param {Object} req - Express request object
   */
  static async logClientUpdated(
    clientId,
    oldValues,
    newValues,
    updatedBy,
    req = {}
  ) {
    try {
      await AuditLog.create({
        action: "client_updated",
        userId: updatedBy,
        resource: "client",
        oldValue: oldValues,
        newValue: newValues,
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          clientId,
          description: `Client ${
            newValues.companyName || oldValues.companyName
          } updated`,
        },
      });
    } catch (error) {
      console.error("Failed to log client update:", error);
    }
  }

  /**
   * Log client deletion
   * @param {string} clientId - ID of deleted client
   * @param {string} companyName - Name of client company
   * @param {string} deletedBy - User who deleted the client
   * @param {Object} req - Express request object
   */
  static async logClientDeleted(clientId, companyName, deletedBy, req = {}) {
    try {
      await AuditLog.create({
        action: "client_deleted",
        userId: deletedBy,
        resource: "client",
        oldValue: { id: clientId, companyName },
        ipAddress: req.ip || req.connection?.remoteAddress,
        userAgent: req.get?.("User-Agent"),
        details: {
          timestamp: new Date(),
          description: `Client ${companyName} deleted`,
        },
      });
    } catch (error) {
      console.error("Failed to log client deletion:", error);
    }
  }
}

module.exports = { AuditService };
