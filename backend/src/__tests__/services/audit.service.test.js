const { AuditService } = require("../../services/audit.service");
const { AuditLog } = require("../../models/AuditLog");

describe("Audit Service", () => {
  let testUser, targetUser, mockReq;

  beforeEach(async () => {
    testUser = await createTestUser({
      name: "Test User",
      email: "test@example.com",
      role: "admin",
    });

    targetUser = await createTestUser({
      name: "Target User",
      email: "target@example.com",
      role: "employee",
    });

    mockReq = {
      ip: "127.0.0.1",
      connection: { remoteAddress: "127.0.0.1" },
      get: jest.fn().mockReturnValue("test-user-agent"),
      originalUrl: "/api/test",
      method: "POST",
    };

    // Suppress console.error for tests
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("logRoleChange", () => {
    it("should log role changes correctly", async () => {
      await AuditService.logRoleChange(
        targetUser._id.toString(),
        "employee",
        "manager",
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "role_change" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.oldValue).toBe("employee");
      expect(auditLog.newValue).toBe("manager");
      expect(auditLog.ipAddress).toBe("127.0.0.1");
      expect(auditLog.userAgent).toBe("test-user-agent");
      expect(auditLog.details.description).toContain(
        "Role changed from employee to manager"
      );
    });

    it("should handle missing request object", async () => {
      await AuditService.logRoleChange(
        targetUser._id.toString(),
        "employee",
        "manager",
        testUser._id.toString()
      );

      const auditLog = await AuditLog.findOne({ action: "role_change" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.ipAddress).toBeUndefined();
      expect(auditLog.userAgent).toBeUndefined();
    });

    it("should handle database errors gracefully", async () => {
      jest
        .spyOn(AuditLog, "create")
        .mockRejectedValue(new Error("Database error"));

      // Should not throw error
      await expect(
        AuditService.logRoleChange(
          targetUser._id.toString(),
          "employee",
          "manager",
          testUser._id.toString(),
          mockReq
        )
      ).resolves.toBeUndefined();

      expect(console.error).toHaveBeenCalledWith(
        "Failed to log role change:",
        expect.any(Error)
      );
    });
  });

  describe("logPermissionChange", () => {
    it("should log permission changes correctly", async () => {
      const changes = {
        old: { "dashboard-view-self": true, "tasks-add": false },
        new: {
          "dashboard-view-self": false,
          "tasks-add": true,
          "tasks-edit": true,
        },
      };

      await AuditService.logPermissionChange(
        "manager",
        changes,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "permission_update" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.roleName).toBe("manager");
      expect(auditLog.oldValue).toEqual(changes.old);
      expect(auditLog.newValue).toEqual(changes.new);
      expect(auditLog.details.changesCount).toBe(3);
      expect(auditLog.details.description).toContain(
        "Permissions updated for role manager"
      );
    });

    it("should handle empty changes object", async () => {
      const changes = { old: {}, new: {} };

      await AuditService.logPermissionChange(
        "employee",
        changes,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "permission_update" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.details.changesCount).toBe(0);
    });
  });

  describe("logAccessAttempt", () => {
    it("should log denied access attempts", async () => {
      await AuditService.logAccessAttempt(
        testUser._id.toString(),
        "/api/admin/users",
        "users-delete",
        false,
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "access_attempt" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.resource).toBe("/api/admin/users");
      expect(auditLog.permission).toBe("users-delete");
      expect(auditLog.granted).toBe(false);
      expect(auditLog.details.url).toBe("/api/test");
      expect(auditLog.details.method).toBe("POST");
    });

    it("should not log granted access attempts", async () => {
      await AuditService.logAccessAttempt(
        testUser._id.toString(),
        "/api/dashboard",
        "dashboard-view-self",
        true,
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "access_attempt" });
      expect(auditLog).toBeNull();
    });
  });

  describe("logUserCreated", () => {
    it("should log user creation correctly", async () => {
      const userData = {
        name: "New User",
        email: "newuser@example.com",
        role: "employee",
        department: "development",
      };

      await AuditService.logUserCreated(
        targetUser._id.toString(),
        userData,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "user_created" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.newValue).toEqual({
        name: userData.name,
        email: userData.email,
        role: userData.role,
        department: userData.department,
      });
      expect(auditLog.details.description).toContain(
        "New User (newuser@example.com) created with role employee"
      );
    });
  });

  describe("logLoginSuccess", () => {
    it("should log successful logins", async () => {
      await AuditService.logLoginSuccess(testUser._id.toString(), mockReq);

      const auditLog = await AuditLog.findOne({ action: "login_success" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.granted).toBe(true);
      expect(auditLog.details.description).toBe("Successful login");
    });
  });

  describe("logLoginFailed", () => {
    it("should log failed login attempts", async () => {
      await AuditService.logLoginFailed("failed@example.com", mockReq);

      const auditLog = await AuditLog.findOne({ action: "login_failed" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.granted).toBe(false);
      expect(auditLog.details.email).toBe("failed@example.com");
      expect(auditLog.details.description).toContain(
        "Failed login attempt for failed@example.com"
      );
    });
  });

  describe("logPasswordChange", () => {
    it("should log password changes", async () => {
      await AuditService.logPasswordChange(testUser._id.toString(), mockReq);

      const auditLog = await AuditLog.findOne({ action: "password_changed" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.granted).toBe(true);
      expect(auditLog.details.description).toBe(
        "Password changed successfully"
      );
    });
  });

  describe("logRoleCreated", () => {
    it("should log role creation", async () => {
      const permissions = {
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
      };

      await AuditService.logRoleCreated(
        "custom-role",
        permissions,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "role_created" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.roleName).toBe("custom-role");
      expect(auditLog.newValue).toEqual(permissions);
      expect(auditLog.details.permissionCount).toBe(2); // Only true permissions
      expect(auditLog.details.description).toBe("Role custom-role created");
    });
  });

  describe("logRoleDeletion", () => {
    it("should log role deletion", async () => {
      await AuditService.logRoleDeletion(
        "deleted-role",
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "role_deleted" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.roleName).toBe("deleted-role");
      expect(auditLog.details.description).toBe("Role deleted-role deleted");
    });
  });

  describe("logUserDeletion", () => {
    it("should log user deletion", async () => {
      const userData = {
        name: "Deleted User",
        email: "deleted@example.com",
        role: "employee",
      };

      await AuditService.logUserDeletion(
        targetUser._id.toString(),
        userData,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "user_deleted" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.oldValue).toEqual({
        name: userData.name,
        email: userData.email,
        role: userData.role,
      });
      expect(auditLog.details.description).toContain(
        "Deleted User (deleted@example.com) deleted"
      );
    });
  });

  describe("logPasswordReset", () => {
    it("should log password resets", async () => {
      await AuditService.logPasswordReset(
        targetUser._id.toString(),
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "password_reset" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.granted).toBe(true);
      expect(auditLog.details.description).toBe(
        "Password reset by administrator"
      );
    });
  });

  describe("logDepartmentCreated", () => {
    it("should log department creation", async () => {
      const departmentId = "dept-123";
      const departmentName = "Engineering";

      await AuditService.logDepartmentCreated(
        departmentId,
        departmentName,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "department_created" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.resource).toBe("department");
      expect(auditLog.newValue).toEqual({
        id: departmentId,
        name: departmentName,
      });
      expect(auditLog.details.description).toBe(
        "Department Engineering created"
      );
    });
  });

  describe("logDepartmentUpdated", () => {
    it("should log department updates", async () => {
      const departmentId = "dept-123";
      const oldValues = { name: "Old Name", description: "Old Description" };
      const newValues = { name: "New Name", description: "New Description" };

      await AuditService.logDepartmentUpdated(
        departmentId,
        oldValues,
        newValues,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "department_updated" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.resource).toBe("department");
      expect(auditLog.oldValue).toEqual(oldValues);
      expect(auditLog.newValue).toEqual(newValues);
      expect(auditLog.details.departmentId).toBe(departmentId);
    });
  });

  describe("logDepartmentDeleted", () => {
    it("should log department deletion", async () => {
      const departmentId = "dept-123";
      const departmentName = "Deleted Department";

      await AuditService.logDepartmentDeleted(
        departmentId,
        departmentName,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "department_deleted" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.resource).toBe("department");
      expect(auditLog.oldValue).toEqual({
        id: departmentId,
        name: departmentName,
      });
      expect(auditLog.details.description).toBe(
        "Department Deleted Department deleted"
      );
    });
  });

  describe("logDepartmentAssignment", () => {
    it("should log department assignments", async () => {
      const oldDepartmentId = "dept-old";
      const newDepartmentId = "dept-new";

      await AuditService.logDepartmentAssignment(
        targetUser._id.toString(),
        oldDepartmentId,
        newDepartmentId,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({
        action: "department_assignment",
      });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.resource).toBe("department");
      expect(auditLog.oldValue).toEqual({ departmentId: oldDepartmentId });
      expect(auditLog.newValue).toEqual({ departmentId: newDepartmentId });
    });
  });

  describe("logTeamAssignment", () => {
    it("should log team assignments", async () => {
      const managerId = testUser._id.toString();

      await AuditService.logTeamAssignment(
        targetUser._id.toString(),
        managerId,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "team_assignment" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.resource).toBe("team");
      expect(auditLog.newValue).toEqual({ managerId });
      expect(auditLog.details.description).toBe(
        "User assigned to manager's team"
      );
    });
  });

  describe("logTeamRemoval", () => {
    it("should log team removals", async () => {
      const managerId = testUser._id.toString();

      await AuditService.logTeamRemoval(
        targetUser._id.toString(),
        managerId,
        testUser._id.toString(),
        mockReq
      );

      const auditLog = await AuditLog.findOne({ action: "team_removal" });
      expect(auditLog).toBeTruthy();
      expect(auditLog.userId.toString()).toBe(testUser._id.toString());
      expect(auditLog.targetUserId.toString()).toBe(targetUser._id.toString());
      expect(auditLog.resource).toBe("team");
      expect(auditLog.oldValue).toEqual({ managerId });
      expect(auditLog.details.description).toBe(
        "User removed from manager's team"
      );
    });
  });

  describe("getAuditTrail", () => {
    beforeEach(async () => {
      // Create some test audit logs
      await AuditLog.create({
        action: "role_change",
        userId: testUser._id,
        targetUserId: targetUser._id,
        oldValue: "employee",
        newValue: "manager",
        details: { description: "Test role change" },
      });

      await AuditLog.create({
        action: "login_success",
        userId: targetUser._id,
        granted: true,
        details: { description: "Test login" },
      });

      await AuditLog.create({
        action: "permission_update",
        userId: testUser._id,
        roleName: "manager",
        oldValue: { "tasks-add": false },
        newValue: { "tasks-add": true },
        details: { description: "Test permission update" },
      });
    });

    it("should return audit trail with default parameters", async () => {
      const auditTrail = await AuditService.getAuditTrail();

      expect(auditTrail).toBeInstanceOf(Array);
      expect(auditTrail.length).toBeGreaterThan(0);
      expect(auditTrail[0]).toHaveProperty("action");
      expect(auditTrail[0]).toHaveProperty("createdAt");
    });

    it("should filter by userId", async () => {
      const auditTrail = await AuditService.getAuditTrail({
        userId: testUser._id.toString(),
      });

      expect(auditTrail.length).toBeGreaterThan(0);
      auditTrail.forEach((log) => {
        expect(log.userId.toString()).toBe(testUser._id.toString());
      });
    });

    it("should filter by targetUserId", async () => {
      const auditTrail = await AuditService.getAuditTrail({
        targetUserId: targetUser._id.toString(),
      });

      expect(auditTrail.length).toBeGreaterThan(0);
      auditTrail.forEach((log) => {
        expect(log.targetUserId.toString()).toBe(targetUser._id.toString());
      });
    });

    it("should filter by action", async () => {
      const auditTrail = await AuditService.getAuditTrail({
        action: "role_change",
      });

      expect(auditTrail.length).toBeGreaterThan(0);
      auditTrail.forEach((log) => {
        expect(log.action).toBe("role_change");
      });
    });

    it("should filter by date range", async () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

      const auditTrail = await AuditService.getAuditTrail({
        startDate: twoHoursAgo.toISOString(),
        endDate: now.toISOString(),
      });

      expect(auditTrail).toBeInstanceOf(Array);
      auditTrail.forEach((log) => {
        expect(new Date(log.createdAt)).toBeInstanceOf(Date);
      });
    });

    it("should respect limit and skip parameters", async () => {
      const auditTrail = await AuditService.getAuditTrail({
        limit: 2,
        skip: 1,
      });

      expect(auditTrail.length).toBeLessThanOrEqual(2);
    });

    it("should handle database errors gracefully", async () => {
      jest.spyOn(AuditLog, "find").mockImplementation(() => {
        throw new Error("Database error");
      });

      const auditTrail = await AuditService.getAuditTrail();

      expect(auditTrail).toEqual([]);
      expect(console.error).toHaveBeenCalledWith(
        "Failed to get audit trail:",
        expect.any(Error)
      );
    });
  });

  describe("getAuditStats", () => {
    beforeEach(async () => {
      // Create test audit logs for statistics
      await AuditLog.create({
        action: "login_success",
        userId: testUser._id,
        granted: true,
      });

      await AuditLog.create({
        action: "login_failed",
        granted: false,
      });

      await AuditLog.create({
        action: "access_attempt",
        userId: testUser._id,
        granted: false,
      });

      await AuditLog.create({
        action: "role_change",
        userId: testUser._id,
        targetUserId: targetUser._id,
      });
    });

    it("should return audit statistics", async () => {
      const stats = await AuditService.getAuditStats();

      expect(stats).toMatchObject({
        totalEvents: expect.any(Number),
        failedAccess: expect.any(Number),
        actionBreakdown: expect.any(Array),
      });

      expect(stats.totalEvents).toBeGreaterThan(0);
      expect(stats.actionBreakdown.length).toBeGreaterThan(0);
      expect(stats.actionBreakdown[0]).toMatchObject({
        _id: expect.any(String),
        count: expect.any(Number),
        lastOccurrence: expect.any(Date),
      });
    });

    it("should filter statistics by date range", async () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      const stats = await AuditService.getAuditStats({
        startDate: oneHourAgo.toISOString(),
        endDate: now.toISOString(),
      });

      expect(stats).toMatchObject({
        totalEvents: expect.any(Number),
        failedAccess: expect.any(Number),
        actionBreakdown: expect.any(Array),
      });
    });

    it("should handle database errors gracefully", async () => {
      jest
        .spyOn(AuditLog, "aggregate")
        .mockRejectedValue(new Error("Database error"));

      const stats = await AuditService.getAuditStats();

      expect(stats).toEqual({
        totalEvents: 0,
        failedAccess: 0,
        actionBreakdown: [],
      });
      expect(console.error).toHaveBeenCalledWith(
        "Failed to get audit stats:",
        expect.any(Error)
      );
    });
  });

  describe("Security threat detection", () => {
    describe("logAccountLocked", () => {
      it("should log account lockouts", async () => {
        await AuditService.logAccountLocked(
          targetUser._id.toString(),
          "Multiple failed login attempts",
          "system",
          mockReq
        );

        const auditLog = await AuditLog.findOne({ action: "account_locked" });
        expect(auditLog).toBeTruthy();
        expect(auditLog.targetUserId.toString()).toBe(
          targetUser._id.toString()
        );
        expect(auditLog.granted).toBe(false);
        expect(auditLog.details.reason).toBe("Multiple failed login attempts");
        expect(auditLog.details.lockedBy).toBe("system");
      });
    });

    describe("logSuspiciousActivity", () => {
      it("should log suspicious activities", async () => {
        const details = {
          attemptCount: 10,
          timeWindow: "5 minutes",
        };

        await AuditService.logSuspiciousActivity(
          testUser._id.toString(),
          "rapid_access_attempts",
          details,
          mockReq
        );

        const auditLog = await AuditLog.findOne({
          action: "suspicious_activity",
        });
        expect(auditLog).toBeTruthy();
        expect(auditLog.userId.toString()).toBe(testUser._id.toString());
        expect(auditLog.granted).toBe(false);
        expect(auditLog.details.activityType).toBe("rapid_access_attempts");
        expect(auditLog.details.attemptCount).toBe(10);
        expect(auditLog.details.timeWindow).toBe("5 minutes");
      });
    });

    describe("logRoleEscalationAttempt", () => {
      it("should log role escalation attempts", async () => {
        await AuditService.logRoleEscalationAttempt(
          testUser._id.toString(),
          "admin",
          "employee",
          mockReq
        );

        const auditLog = await AuditLog.findOne({
          action: "role_escalation_attempt",
        });
        expect(auditLog).toBeTruthy();
        expect(auditLog.userId.toString()).toBe(testUser._id.toString());
        expect(auditLog.granted).toBe(false);
        expect(auditLog.oldValue).toBe("employee");
        expect(auditLog.newValue).toBe("admin");
        expect(auditLog.details.description).toContain(
          "Attempted role escalation from employee to admin"
        );
      });
    });

    describe("detectSecurityThreats", () => {
      beforeEach(async () => {
        // Create multiple failed login attempts
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        for (let i = 0; i < 6; i++) {
          await AuditLog.create({
            action: "login_failed",
            granted: false,
            ipAddress: "127.0.0.1",
            createdAt: new Date(oneHourAgo.getTime() + i * 60 * 1000),
          });
        }
      });

      it("should detect multiple failed logins", async () => {
        mockReq.body = { email: "test@example.com" };

        await AuditService.detectSecurityThreats(
          testUser._id.toString(),
          mockReq
        );

        const threatLog = await AuditLog.findOne({
          action: "multiple_failed_logins",
        });
        expect(threatLog).toBeTruthy();
        expect(threatLog.granted).toBe(false);
        expect(threatLog.details.email).toBe("test@example.com");
        expect(threatLog.details.attemptCount).toBeGreaterThanOrEqual(5);
      });

      it("should detect unusual access patterns", async () => {
        // Create access logs from multiple IPs
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const ips = ["192.168.1.1", "10.0.0.1", "172.16.0.1", "203.0.113.1"];

        for (const ip of ips) {
          await AuditLog.create({
            action: "login_success",
            userId: testUser._id,
            ipAddress: ip,
            createdAt: new Date(
              oneDayAgo.getTime() + Math.random() * 24 * 60 * 60 * 1000
            ),
          });
        }

        await AuditService.detectSecurityThreats(
          testUser._id.toString(),
          mockReq
        );

        const threatLog = await AuditLog.findOne({
          action: "unusual_access_pattern",
        });
        expect(threatLog).toBeTruthy();
        expect(threatLog.userId.toString()).toBe(testUser._id.toString());
        expect(threatLog.details.patternType).toBe("multiple_ip_addresses");
        expect(threatLog.details.ipCount).toBeGreaterThan(3);
      });

      it("should detect rapid access attempts", async () => {
        // Create many recent access attempts
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        for (let i = 0; i < 25; i++) {
          await AuditLog.create({
            action: "access_attempt",
            userId: testUser._id,
            createdAt: new Date(fiveMinutesAgo.getTime() + i * 10 * 1000),
          });
        }

        await AuditService.detectSecurityThreats(
          testUser._id.toString(),
          mockReq
        );

        const threatLog = await AuditLog.findOne({
          action: "suspicious_activity",
        });
        expect(threatLog).toBeTruthy();
        expect(threatLog.userId.toString()).toBe(testUser._id.toString());
        expect(threatLog.details.activityType).toBe("rapid_access_attempts");
        expect(threatLog.details.attemptCount).toBeGreaterThan(20);
      });

      it("should handle detection errors gracefully", async () => {
        jest
          .spyOn(AuditLog, "countDocuments")
          .mockRejectedValue(new Error("Database error"));

        await expect(
          AuditService.detectSecurityThreats(testUser._id.toString(), mockReq)
        ).resolves.toBeUndefined();

        expect(console.error).toHaveBeenCalledWith(
          "Failed to detect security threats:",
          expect.any(Error)
        );
      });
    });

    describe("getSecurityThreatSummary", () => {
      beforeEach(async () => {
        // Create various security-related audit logs
        await AuditLog.create({ action: "login_failed", granted: false });
        await AuditLog.create({ action: "suspicious_activity" });
        await AuditLog.create({
          action: "role_escalation_attempt",
          granted: false,
        });
        await AuditLog.create({
          action: "multiple_failed_logins",
          granted: false,
        });
        await AuditLog.create({
          action: "unusual_access_pattern",
          granted: false,
        });
        await AuditLog.create({ action: "account_locked", granted: false });
      });

      it("should return security threat summary", async () => {
        const summary = await AuditService.getSecurityThreatSummary();

        expect(summary).toMatchObject({
          failedLogins: expect.any(Number),
          suspiciousActivities: expect.any(Number),
          roleEscalationAttempts: expect.any(Number),
          multipleFailedLogins: expect.any(Number),
          unusualAccessPatterns: expect.any(Number),
          accountLockouts: expect.any(Number),
        });

        expect(summary.failedLogins).toBeGreaterThanOrEqual(1);
        expect(summary.suspiciousActivities).toBeGreaterThanOrEqual(1);
        expect(summary.roleEscalationAttempts).toBeGreaterThanOrEqual(1);
      });

      it("should filter by date range", async () => {
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

        const summary = await AuditService.getSecurityThreatSummary({
          startDate: oneHourAgo.toISOString(),
          endDate: now.toISOString(),
        });

        expect(summary).toMatchObject({
          failedLogins: expect.any(Number),
          suspiciousActivities: expect.any(Number),
          roleEscalationAttempts: expect.any(Number),
          multipleFailedLogins: expect.any(Number),
          unusualAccessPatterns: expect.any(Number),
          accountLockouts: expect.any(Number),
        });
      });
    });
  });
});
