const request = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");
const { requirePermission } = require("../../middleware/permissions");
const { authenticate } = require("../../middleware/auth");
const { Role } = require("../../models/Role");
const { User } = require("../../models/User");
const { AuditService } = require("../../services/audit.service");

// Mock audit service
jest.mock("../../services/audit.service");

describe("API Security Integration Tests", () => {
  let app, adminUser, managerUser, employeeUser, clientUser;
  let adminToken, managerToken, employeeToken, clientToken;

  beforeAll(async () => {
    // Setup Express app with middleware
    app = express();
    app.use(express.json());

    // Test routes with different permission requirements
    app.get(
      "/api/admin-only",
      authenticate,
      requirePermission("settings-manage-roles"),
      (req, res) => {
        res.json({ message: "Admin only access granted" });
      }
    );

    app.get(
      "/api/manager-team",
      authenticate,
      requirePermission("team-view-team"),
      (req, res) => {
        res.json({ message: "Manager team access granted" });
      }
    );

    app.get(
      "/api/employee-self",
      authenticate,
      requirePermission("dashboard-view-self"),
      (req, res) => {
        res.json({ message: "Employee self access granted" });
      }
    );

    app.get(
      "/api/client-tasks",
      authenticate,
      requirePermission("tasks-view-self"),
      (req, res) => {
        res.json({ message: "Client tasks access granted" });
      }
    );

    app.get("/api/public", (req, res) => {
      res.json({ message: "Public access" });
    });

    // Error handling middleware
    app.use((err, req, res, next) => {
      res.status(500).json({ error: err.message });
    });
  });

  beforeEach(async () => {
    // Create test users with different roles
    adminUser = await createTestUser({
      name: "Admin User",
      email: "admin@example.com",
      role: "admin",
    });

    managerUser = await createTestUser({
      name: "Manager User",
      email: "manager@example.com",
      role: "manager",
    });

    employeeUser = await createTestUser({
      name: "Employee User",
      email: "employee@example.com",
      role: "employee",
    });

    clientUser = await createTestUser({
      name: "Client User",
      email: "client@example.com",
      role: "client",
    });

    // Create JWT tokens
    const jwtSecret = process.env.JWT_SECRET || "test-secret";
    adminToken = jwt.sign({ id: adminUser._id, role: "admin" }, jwtSecret, {
      expiresIn: "1h",
    });
    managerToken = jwt.sign(
      { id: managerUser._id, role: "manager" },
      jwtSecret,
      { expiresIn: "1h" }
    );
    employeeToken = jwt.sign(
      { id: employeeUser._id, role: "employee" },
      jwtSecret,
      { expiresIn: "1h" }
    );
    clientToken = jwt.sign({ id: clientUser._id, role: "client" }, jwtSecret, {
      expiresIn: "1h",
    });

    // Reset mocks
    jest.clearAllMocks();
  });

  describe("Authentication Tests", () => {
    it("should allow access with valid token", async () => {
      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body.message).toBe("Employee self access granted");
    });

    it("should deny access without token", async () => {
      const response = await request(app).get("/api/employee-self").expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should deny access with invalid token", async () => {
      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", "Bearer invalid-token")
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should deny access with expired token", async () => {
      const expiredToken = jwt.sign(
        { id: employeeUser._id, role: "employee" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "-1h" }
      );

      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${expiredToken}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should allow access to public endpoints without token", async () => {
      const response = await request(app).get("/api/public").expect(200);

      expect(response.body.message).toBe("Public access");
    });
  });

  describe("Authorization Tests", () => {
    describe("Admin Role Tests", () => {
      it("should allow admin access to admin-only endpoints", async () => {
        const response = await request(app)
          .get("/api/admin-only")
          .set("Authorization", `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.message).toBe("Admin only access granted");
      });

      it("should allow admin access to manager endpoints", async () => {
        const response = await request(app)
          .get("/api/manager-team")
          .set("Authorization", `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.message).toBe("Manager team access granted");
      });

      it("should allow admin access to employee endpoints", async () => {
        const response = await request(app)
          .get("/api/employee-self")
          .set("Authorization", `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.message).toBe("Employee self access granted");
      });
    });

    describe("Manager Role Tests", () => {
      it("should deny manager access to admin-only endpoints", async () => {
        const response = await request(app)
          .get("/api/admin-only")
          .set("Authorization", `Bearer ${managerToken}`)
          .expect(403);

        expect(response.body).toHaveProperty("error", "Access denied");
        expect(response.body.message).toContain("Insufficient permissions");
      });

      it("should allow manager access to team endpoints", async () => {
        const response = await request(app)
          .get("/api/manager-team")
          .set("Authorization", `Bearer ${managerToken}`)
          .expect(200);

        expect(response.body.message).toBe("Manager team access granted");
      });

      it("should allow manager access to employee endpoints", async () => {
        const response = await request(app)
          .get("/api/employee-self")
          .set("Authorization", `Bearer ${managerToken}`)
          .expect(200);

        expect(response.body.message).toBe("Employee self access granted");
      });
    });

    describe("Employee Role Tests", () => {
      it("should deny employee access to admin-only endpoints", async () => {
        const response = await request(app)
          .get("/api/admin-only")
          .set("Authorization", `Bearer ${employeeToken}`)
          .expect(403);

        expect(response.body).toHaveProperty("error", "Access denied");
      });

      it("should deny employee access to manager team endpoints", async () => {
        const response = await request(app)
          .get("/api/manager-team")
          .set("Authorization", `Bearer ${employeeToken}`)
          .expect(403);

        expect(response.body).toHaveProperty("error", "Access denied");
      });

      it("should allow employee access to self endpoints", async () => {
        const response = await request(app)
          .get("/api/employee-self")
          .set("Authorization", `Bearer ${employeeToken}`)
          .expect(200);

        expect(response.body.message).toBe("Employee self access granted");
      });
    });

    describe("Client Role Tests", () => {
      it("should deny client access to admin endpoints", async () => {
        const response = await request(app)
          .get("/api/admin-only")
          .set("Authorization", `Bearer ${clientToken}`)
          .expect(403);

        expect(response.body).toHaveProperty("error", "Access denied");
      });

      it("should deny client access to manager endpoints", async () => {
        const response = await request(app)
          .get("/api/manager-team")
          .set("Authorization", `Bearer ${clientToken}`)
          .expect(403);

        expect(response.body).toHaveProperty("error", "Access denied");
      });

      it("should allow client access to their task endpoints", async () => {
        const response = await request(app)
          .get("/api/client-tasks")
          .set("Authorization", `Bearer ${clientToken}`)
          .expect(200);

        expect(response.body.message).toBe("Client tasks access granted");
      });
    });
  });

  describe("Permission Bypass Attempts", () => {
    it("should log and deny role escalation attempts", async () => {
      // Try to access admin endpoint with employee token
      const response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");

      // Verify audit logging
      expect(AuditService.logAccessAttempt).toHaveBeenCalledWith(
        employeeUser._id.toString(),
        "/api/admin-only",
        "settings-manage-roles",
        false,
        expect.any(Object)
      );

      expect(AuditService.detectSecurityThreats).toHaveBeenCalledWith(
        employeeUser._id.toString(),
        expect.any(Object)
      );
    });

    it("should handle token manipulation attempts", async () => {
      // Create a token with manipulated role
      const manipulatedToken = jwt.sign(
        { id: employeeUser._id, role: "admin" }, // Employee trying to claim admin role
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${manipulatedToken}`)
        .expect(403);

      // Should still be denied because user's actual role in DB is 'employee'
      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should handle multiple rapid access attempts", async () => {
      // Make multiple rapid requests
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app)
            .get("/api/admin-only")
            .set("Authorization", `Bearer ${employeeToken}`)
        );
      }

      const responses = await Promise.all(promises);

      // All should be denied
      responses.forEach((response) => {
        expect(response.status).toBe(403);
      });

      // Should trigger security monitoring
      expect(AuditService.detectSecurityThreats).toHaveBeenCalled();
    });

    it("should handle requests with missing user data", async () => {
      // Create token for non-existent user
      const nonExistentToken = jwt.sign(
        { id: "507f1f77bcf86cd799439011", role: "admin" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${nonExistentToken}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("Custom Role Permission Tests", () => {
    let customRole, customUser, customToken;

    beforeEach(async () => {
      // Create custom role with specific permissions
      customRole = await createTestRole({
        name: "custom-test-role",
        displayName: "Custom Test Role",
        permissions: {
          "dashboard-view-self": true,
          "tasks-view-team": true,
          "settings-manage-roles": false,
          "team-view-team": false,
        },
      });

      customUser = await createTestUser({
        name: "Custom User",
        email: "custom@example.com",
        role: "custom-test-role",
      });

      customToken = jwt.sign(
        { id: customUser._id, role: "custom-test-role" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );
    });

    it("should allow access based on custom role permissions", async () => {
      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${customToken}`)
        .expect(200);

      expect(response.body.message).toBe("Employee self access granted");
    });

    it("should deny access based on custom role restrictions", async () => {
      const response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${customToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should deny access to team endpoints for custom role without team permissions", async () => {
      const response = await request(app)
        .get("/api/manager-team")
        .set("Authorization", `Bearer ${customToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });
  });

  describe("Database Consistency Tests", () => {
    it("should handle role changes during active sessions", async () => {
      // First, verify employee can access self endpoint
      let response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body.message).toBe("Employee self access granted");

      // Change user role in database
      await User.findByIdAndUpdate(employeeUser._id, { role: "client" });

      // Token still says 'employee' but DB says 'client'
      // Should use DB role for permission check
      response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should handle deleted users gracefully", async () => {
      // Delete user from database
      await User.findByIdAndDelete(employeeUser._id);

      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should handle role permission updates", async () => {
      // Create custom role
      const customRole = await createTestRole({
        name: "dynamic-role",
        permissions: {
          "dashboard-view-self": true,
          "settings-manage-roles": false,
        },
      });

      const customUser = await createTestUser({
        role: "dynamic-role",
      });

      const customToken = jwt.sign(
        { id: customUser._id, role: "dynamic-role" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      // Initially should be denied admin access
      let response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${customToken}`)
        .expect(403);

      // Update role permissions
      await Role.findOneAndUpdate(
        { name: "dynamic-role" },
        { $set: { "permissions.settings-manage-roles": true } }
      );

      // Should still be denied due to caching (until cache expires or is invalidated)
      response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${customToken}`)
        .expect(403);
    });
  });

  describe("Error Handling Tests", () => {
    it("should handle database connection errors gracefully", async () => {
      // Mock database error
      jest
        .spyOn(User, "findById")
        .mockRejectedValue(new Error("Database connection error"));

      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(500);

      expect(response.body).toHaveProperty("error");
    });

    it("should handle permission middleware errors", async () => {
      // Mock permission error
      const originalGetUserPermissions =
        require("../../middleware/permissions").getUserPermissions;
      require("../../middleware/permissions").getUserPermissions = jest
        .fn()
        .mockRejectedValue(new Error("Permission service error"));

      const response = await request(app)
        .get("/api/employee-self")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(500);

      expect(response.body).toHaveProperty("error");

      // Restore original function
      require("../../middleware/permissions").getUserPermissions =
        originalGetUserPermissions;
    });

    it("should handle audit service failures gracefully", async () => {
      AuditService.logAccessAttempt.mockRejectedValue(
        new Error("Audit service error")
      );

      // Should still deny access even if audit fails
      const response = await request(app)
        .get("/api/admin-only")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });
  });

  describe("Rate Limiting and Security Monitoring", () => {
    it("should track failed access attempts", async () => {
      // Make multiple failed attempts
      for (let i = 0; i < 5; i++) {
        await request(app)
          .get("/api/admin-only")
          .set("Authorization", `Bearer ${employeeToken}`)
          .expect(403);
      }

      // Verify audit logging was called for each attempt
      expect(AuditService.logAccessAttempt).toHaveBeenCalledTimes(5);
      expect(AuditService.detectSecurityThreats).toHaveBeenCalledTimes(5);
    });

    it("should handle concurrent access attempts", async () => {
      const promises = [];

      // Make concurrent requests
      for (let i = 0; i < 20; i++) {
        promises.push(
          request(app)
            .get("/api/admin-only")
            .set("Authorization", `Bearer ${employeeToken}`)
        );
      }

      const responses = await Promise.all(promises);

      // All should be denied
      responses.forEach((response) => {
        expect(response.status).toBe(403);
      });

      // Should trigger security monitoring
      expect(AuditService.detectSecurityThreats).toHaveBeenCalled();
    });
  });
});
