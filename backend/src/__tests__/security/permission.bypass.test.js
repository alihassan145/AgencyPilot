const request = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");
const {
  requirePermission,
  buildScopeQuery,
} = require("../../middleware/permissions");
const { auth } = require("../../middleware/auth");
const { Role } = require("../../models/Role");
const { User } = require("../../models/User");
const { AuditService } = require("../../services/audit.service");
const { cacheService } = require("../../services/cache.service");

// Mock dependencies
jest.mock("../../services/audit.service");
jest.mock("../../services/cache.service");
jest.mock("../../middleware/securityMonitoring");

describe("Permission Bypass Security Tests", () => {
  let app, adminUser, employeeUser, maliciousUser;
  let adminToken, employeeToken, maliciousToken;

  beforeAll(async () => {
    // Setup Express app
    app = express();
    app.use(express.json());

    // Test routes for different attack vectors
    app.get(
      "/api/admin/users",
      auth,
      requirePermission("team-view-all"),
      (req, res) => {
        res.json({ users: ["admin", "manager", "employee"] });
      }
    );

    app.post(
      "/api/admin/roles",
      auth,
      requirePermission("settings-manage-roles"),
      (req, res) => {
        res.json({ message: "Role created" });
      }
    );

    app.delete(
      "/api/admin/users/:id",
      auth,
      requirePermission("team-delete"),
      (req, res) => {
        res.json({ message: "User deleted" });
      }
    );

    app.get(
      "/api/sensitive-data",
      auth,
      requirePermission("admin-all"),
      (req, res) => {
        res.json({ sensitiveData: "classified information" });
      }
    );

    // Route that uses scope query building
    app.get("/api/scoped-data", auth, async (req, res) => {
      try {
        const scopeQuery = await buildScopeQuery(req.user, "dashboard", {});
        res.json({ query: scopeQuery, user: req.user.role });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    app.use((err, req, res, next) => {
      res.status(500).json({ error: err.message });
    });
  });

  beforeEach(async () => {
    // Create test users
    adminUser = await createTestUser({
      name: "Admin User",
      email: "admin@example.com",
      role: "admin",
    });

    employeeUser = await createTestUser({
      name: "Employee User",
      email: "employee@example.com",
      role: "employee",
    });

    maliciousUser = await createTestUser({
      name: "Malicious User",
      email: "malicious@example.com",
      role: "employee",
    });

    // Create tokens
    const jwtSecret = process.env.JWT_SECRET || "test-secret";
    adminToken = jwt.sign({ id: adminUser._id, role: "admin" }, jwtSecret, {
      expiresIn: "1h",
    });
    employeeToken = jwt.sign(
      { id: employeeUser._id, role: "employee" },
      jwtSecret,
      { expiresIn: "1h" }
    );
    maliciousToken = jwt.sign(
      { id: maliciousUser._id, role: "employee" },
      jwtSecret,
      { expiresIn: "1h" }
    );

    // Reset mocks
    jest.clearAllMocks();
    cacheService.get.mockReturnValue(null);
    cacheService.set.mockReturnValue(true);
  });

  describe("Token Manipulation Attacks", () => {
    it("should prevent role escalation via token manipulation", async () => {
      // Create token claiming admin role but user is actually employee
      const fakeAdminToken = jwt.sign(
        { id: employeeUser._id, role: "admin" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${fakeAdminToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");

      // Verify security monitoring was triggered
      expect(AuditService.logAccessAttempt).toHaveBeenCalledWith(
        employeeUser._id.toString(),
        "/api/admin/users",
        "team-view-all",
        false,
        expect.any(Object)
      );
    });

    it("should prevent privilege escalation with modified token payload", async () => {
      // Try to create a token with additional privileges
      const escalatedToken = jwt.sign(
        {
          id: employeeUser._id,
          role: "employee",
          isAdmin: true, // Additional field that shouldn't matter
          permissions: ["admin-all"], // Fake permissions
        },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/sensitive-data")
        .set("Authorization", `Bearer ${escalatedToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should prevent token reuse after role change", async () => {
      // First verify employee can access employee endpoint
      let response = await request(app)
        .get("/api/scoped-data")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body.user).toBe("employee");

      // Admin changes user role to a more restrictive role
      await User.findByIdAndUpdate(employeeUser._id, { role: "client" });

      // Token still claims 'employee' but user is now 'client'
      // Should use actual DB role, not token role
      response = await request(app)
        .get("/api/scoped-data")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(200);

      expect(response.body.user).toBe("client"); // Should reflect DB role
    });

    it("should handle tokens with invalid signatures", async () => {
      const invalidToken = jwt.sign(
        { id: employeeUser._id, role: "admin" },
        "wrong-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${invalidToken}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should prevent token forgery attempts", async () => {
      // Manually crafted token without proper signature
      const forgedToken =
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Iiwicm9sZSI6ImFkbWluIn0.invalid-signature";

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${forgedToken}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });
  });

  describe("Permission Cache Manipulation", () => {
    it("should prevent cache poisoning attacks", async () => {
      // Mock cache to return admin permissions for employee
      cacheService.get.mockReturnValue({
        "team-view-all": true,
        "settings-manage-roles": true,
        "admin-all": true,
      });

      // Should still check database role and deny access
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should handle cache service failures securely", async () => {
      // Mock cache service to throw error
      cacheService.get.mockImplementation(() => {
        throw new Error("Cache service error");
      });

      // Should fall back to database permissions and still work correctly
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty("users");
    });

    it("should prevent cache key manipulation", async () => {
      // Even if cache returns wrong permissions, should verify against user's actual role
      cacheService.get.mockImplementation((key) => {
        if (key === "permissions:employee") {
          return { "admin-all": true }; // Wrong permissions for employee
        }
        return null;
      });

      const response = await request(app)
        .get("/api/sensitive-data")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });
  });

  describe("Database Injection and Manipulation", () => {
    it("should prevent NoSQL injection in user lookup", async () => {
      // Create token with malicious user ID
      const maliciousToken = jwt.sign(
        { id: { $ne: null }, role: "admin" }, // NoSQL injection attempt
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${maliciousToken}`)
        .expect(401);

      expect(response.body).toHaveProperty("error");
    });

    it("should prevent role field manipulation in database", async () => {
      // Try to directly modify user role in a way that bypasses validation
      const originalRole = employeeUser.role;

      // Attempt to modify role field directly (this should be prevented by proper validation)
      try {
        await User.findByIdAndUpdate(employeeUser._id, {
          role: "admin",
          $unset: { isActive: 1 }, // Try to remove validation fields
        });
      } catch (error) {
        // Expected to fail due to validation
      }

      // Verify role change was properly handled
      const updatedUser = await User.findById(employeeUser._id);

      // Even if role was changed, token should be validated against current DB state
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should handle concurrent role modifications", async () => {
      // Simulate concurrent requests while role is being modified
      const promises = [];

      // Start multiple requests
      for (let i = 0; i < 5; i++) {
        promises.push(
          request(app)
            .get("/api/admin/users")
            .set("Authorization", `Bearer ${employeeToken}`)
        );
      }

      // Modify role during requests
      setTimeout(async () => {
        await User.findByIdAndUpdate(employeeUser._id, { role: "admin" });
      }, 10);

      const responses = await Promise.all(promises);

      // All should be denied since they started as employee
      responses.forEach((response) => {
        expect(response.status).toBe(403);
      });
    });
  });

  describe("Scope Query Manipulation", () => {
    it("should prevent scope escalation attacks", async () => {
      // Create malicious user object with fake team data
      const maliciousUserData = {
        id: maliciousUser._id.toString(),
        role: "employee",
        reportingManagers: ["fake-manager-id"], // Fake manager assignment
        isAdmin: true, // Fake admin flag
      };

      // Mock the auth middleware to inject malicious user data
      const originalAuth = auth;
      const maliciousAuth = (req, res, next) => {
        req.user = maliciousUserData;
        next();
      };

      // Replace auth middleware temporarily
      app._router.stack.forEach((layer) => {
        if (layer.handle === originalAuth) {
          layer.handle = maliciousAuth;
        }
      });

      const response = await request(app)
        .get("/api/scoped-data")
        .set("Authorization", `Bearer ${maliciousToken}`)
        .expect(200);

      // Should still be treated as employee despite fake data
      expect(response.body.user).toBe("employee");

      // Scope query should be limited to self
      expect(response.body.query).toHaveProperty("$or");
      expect(response.body.query.$or).toEqual(
        expect.arrayContaining([{ user: maliciousUser._id.toString() }])
      );
    });

    it("should prevent team member enumeration attacks", async () => {
      // Create manager with team members
      const manager = await createTestUser({
        name: "Manager",
        email: "manager@example.com",
        role: "manager",
      });

      const teamMember = await createTestUser({
        name: "Team Member",
        email: "team@example.com",
        role: "employee",
        reportingManagers: [manager._id],
      });

      const managerToken = jwt.sign(
        { id: manager._id, role: "manager" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      // Manager should only see their team members
      const response = await request(app)
        .get("/api/scoped-data")
        .set("Authorization", `Bearer ${managerToken}`)
        .expect(200);

      expect(response.body.query).toHaveProperty("$or");

      // Should include team member IDs but not other users
      const userIds = response.body.query.$or
        .filter((condition) => condition.user && condition.user.$in)
        .flatMap((condition) => condition.user.$in);

      expect(userIds).toContain(manager._id.toString());
      expect(userIds).toContain(teamMember._id.toString());
      expect(userIds).not.toContain(employeeUser._id.toString()); // Not in team
    });

    it("should prevent client data access escalation", async () => {
      // Create client user with specific project access
      const client = await createTestUser({
        name: "Client User",
        email: "client@example.com",
        role: "client",
        client: "client-123",
        clientProjects: [
          { projectId: "project-1", isActive: true },
          { projectId: "project-2", isActive: false },
        ],
      });

      const clientToken = jwt.sign(
        { id: client._id, role: "client" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/scoped-data")
        .set("Authorization", `Bearer ${clientToken}`)
        .expect(200);

      // Should only have access to their client data and active projects
      expect(response.body.query).toHaveProperty("$or");
      expect(response.body.query.$or).toEqual(
        expect.arrayContaining([
          { client: "client-123" },
          { projectId: { $in: ["project-1"] } }, // Only active projects
        ])
      );
    });
  });

  describe("Rate Limiting and Brute Force Protection", () => {
    it("should detect and log rapid permission bypass attempts", async () => {
      const promises = [];

      // Make rapid requests to admin endpoint
      for (let i = 0; i < 20; i++) {
        promises.push(
          request(app)
            .get("/api/admin/users")
            .set("Authorization", `Bearer ${employeeToken}`)
        );
      }

      const responses = await Promise.all(promises);

      // All should be denied
      responses.forEach((response) => {
        expect(response.status).toBe(403);
      });

      // Should trigger security monitoring
      expect(AuditService.logAccessAttempt).toHaveBeenCalledTimes(20);
      expect(AuditService.detectSecurityThreats).toHaveBeenCalled();
    });

    it("should handle distributed bypass attempts", async () => {
      // Simulate requests from different users trying to access admin endpoints
      const users = [employeeUser, maliciousUser];
      const tokens = [employeeToken, maliciousToken];

      const promises = [];

      for (let i = 0; i < 10; i++) {
        const userIndex = i % 2;
        promises.push(
          request(app)
            .get("/api/admin/users")
            .set("Authorization", `Bearer ${tokens[userIndex]}`)
        );
      }

      const responses = await Promise.all(promises);

      // All should be denied
      responses.forEach((response) => {
        expect(response.status).toBe(403);
      });

      // Should log attempts for both users
      expect(AuditService.logAccessAttempt).toHaveBeenCalledTimes(10);
    });

    it("should prevent timing attacks on permission checks", async () => {
      const startTime = Date.now();

      // Make request with valid admin token
      await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(200);

      const adminTime = Date.now() - startTime;

      const startTime2 = Date.now();

      // Make request with invalid employee token
      await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      const employeeTime = Date.now() - startTime2;

      // Response times should be similar to prevent timing attacks
      const timeDifference = Math.abs(adminTime - employeeTime);
      expect(timeDifference).toBeLessThan(100); // Within 100ms
    });
  });

  describe("Error Information Disclosure", () => {
    it("should not leak sensitive information in error messages", async () => {
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(403);

      // Should not reveal internal system details
      expect(response.body.message).not.toContain("database");
      expect(response.body.message).not.toContain("permission matrix");
      expect(response.body.message).not.toContain("role lookup");
      expect(response.body.message).not.toContain(employeeUser._id.toString());

      // Should only contain generic access denied message
      expect(response.body).toMatchObject({
        error: "Access denied",
        message: expect.stringContaining("Insufficient permissions"),
      });
    });

    it("should not expose user enumeration through error messages", async () => {
      // Request with non-existent user ID
      const fakeToken = jwt.sign(
        { id: "507f1f77bcf86cd799439011", role: "admin" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${fakeToken}`)
        .expect(401);

      // Should not reveal whether user exists or not
      expect(response.body.error).not.toContain("user not found");
      expect(response.body.error).not.toContain("invalid user");
    });

    it("should handle permission service errors without information disclosure", async () => {
      // Mock permission service to throw error
      const originalGetUserPermissions =
        require("../../middleware/permissions").getUserPermissions;
      require("../../middleware/permissions").getUserPermissions = jest
        .fn()
        .mockRejectedValue(
          new Error("Internal permission service error with sensitive data")
        );

      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${employeeToken}`)
        .expect(500);

      // Should not expose internal error details
      expect(response.body.error).not.toContain("sensitive data");
      expect(response.body.error).not.toContain("permission service");

      // Restore original function
      require("../../middleware/permissions").getUserPermissions =
        originalGetUserPermissions;
    });
  });

  describe("Session and State Management", () => {
    it("should prevent session fixation attacks", async () => {
      // Create token for one user
      const token1 = jwt.sign(
        { id: employeeUser._id, role: "employee" },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      // Try to use same token structure for different user
      const token2 = jwt.sign(
        { id: adminUser._id, role: "employee" }, // Wrong role for admin user
        process.env.JWT_SECRET || "test-secret",
        { expiresIn: "1h" }
      );

      // First token should work for employee endpoint
      await request(app)
        .get("/api/scoped-data")
        .set("Authorization", `Bearer ${token1}`)
        .expect(200);

      // Second token should be denied for admin endpoint (role mismatch)
      const response = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${token2}`)
        .expect(403);

      expect(response.body).toHaveProperty("error", "Access denied");
    });

    it("should prevent concurrent session abuse", async () => {
      // Make multiple concurrent requests with same token
      const promises = [];

      for (let i = 0; i < 10; i++) {
        promises.push(
          request(app)
            .get("/api/scoped-data")
            .set("Authorization", `Bearer ${employeeToken}`)
        );
      }

      const responses = await Promise.all(promises);

      // All should succeed (legitimate concurrent usage)
      responses.forEach((response) => {
        expect(response.status).toBe(200);
      });

      // But rapid admin access attempts should be monitored
      const adminPromises = [];
      for (let i = 0; i < 10; i++) {
        adminPromises.push(
          request(app)
            .get("/api/admin/users")
            .set("Authorization", `Bearer ${employeeToken}`)
        );
      }

      const adminResponses = await Promise.all(adminPromises);
      adminResponses.forEach((response) => {
        expect(response.status).toBe(403);
      });

      expect(AuditService.detectSecurityThreats).toHaveBeenCalled();
    });
  });
});
