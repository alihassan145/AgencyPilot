const request = require("supertest");
const express = require("express");
const {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  resetRole,
  getRoleStats,
  bulkUpdatePermissions,
} = require("../../controllers/roles.controller");
const { Role } = require("../../models/Role");
const { User } = require("../../models/User");
const { AuditService } = require("../../services/audit.service");
const { PERMISSIONS } = require("../../middleware/permissions");

// Mock dependencies
jest.mock("../../services/audit.service");
jest.mock("../../middleware/permissions", () => ({
  ...jest.requireActual("../../middleware/permissions"),
  invalidatePermissionCache: jest.fn(),
  getUserPermissions: jest.fn(),
}));

const {
  invalidatePermissionCache,
  getUserPermissions,
} = require("../../middleware/permissions");

describe("Roles Controller", () => {
  let app, testUser, testRole, adminUser;

  beforeAll(() => {
    app = express();
    app.use(express.json());

    // Mock auth middleware
    app.use((req, res, next) => {
      req.user = testUser || adminUser;
      next();
    });

    // Setup routes
    app.get("/api/roles", getRoles);
    app.post("/api/roles", createRole);
    app.put("/api/roles/:name", updateRole);
    app.delete("/api/roles/:name", deleteRole);
    app.get("/api/roles/:name/permissions", getRolePermissions);
    app.post("/api/roles/:name/reset", resetRole);
    app.get("/api/roles/stats", getRoleStats);
    app.post("/api/roles/bulk-update", bulkUpdatePermissions);
  });

  beforeEach(async () => {
    // Create test users
    adminUser = await createTestUser({
      name: "Admin User",
      email: "admin@example.com",
      role: "admin",
    });

    testUser = await createTestUser({
      name: "Test User",
      email: "test@example.com",
      role: "manager",
    });

    // Create test role
    testRole = await createTestRole({
      name: "test-custom-role",
      displayName: "Test Custom Role",
      description: "A test custom role",
      color: "green",
      isCustom: true,
      permissions: {
        "dashboard-view-self": true,
        "tasks-view-team": true,
        "tasks-add": false,
      },
      createdBy: adminUser._id,
    });

    // Reset mocks
    jest.clearAllMocks();
    getUserPermissions.mockResolvedValue({
      "dashboard-view-self": true,
      "tasks-view-team": true,
      "tasks-add": false,
    });
  });

  describe("GET /api/roles", () => {
    it("should return all roles with metadata", async () => {
      const response = await request(app).get("/api/roles").expect(200);

      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBeGreaterThan(0);

      const role = response.body.find((r) => r.name === "test-custom-role");
      expect(role).toMatchObject({
        name: "test-custom-role",
        displayName: "Test Custom Role",
        description: "A test custom role",
        color: "green",
        isCustom: true,
        isActive: true,
        permissionCount: expect.any(Number),
        totalPermissions: expect.any(Number),
        userCount: expect.any(Number),
      });
    });

    it("should include system roles", async () => {
      const response = await request(app).get("/api/roles").expect(200);

      const systemRoles = ["admin", "manager", "employee", "client"];
      systemRoles.forEach((roleName) => {
        const role = response.body.find((r) => r.name === roleName);
        expect(role).toBeDefined();
        expect(role.isCustom).toBe(false);
      });
    });

    it("should handle database errors gracefully", async () => {
      jest.spyOn(Role, "find").mockRejectedValue(new Error("Database error"));

      const response = await request(app).get("/api/roles").expect(500);

      expect(response.body).toHaveProperty("message", "Failed to fetch roles");
    });
  });

  describe("POST /api/roles", () => {
    it("should create a new custom role", async () => {
      const newRoleData = {
        name: "new-custom-role",
        displayName: "New Custom Role",
        description: "A new custom role for testing",
        color: "purple",
        permissions: {
          "dashboard-view-self": true,
          "tasks-view-self": true,
          "tasks-add": true,
        },
      };

      const response = await request(app)
        .post("/api/roles")
        .send(newRoleData)
        .expect(201);

      expect(response.body).toMatchObject({
        name: "new-custom-role",
        displayName: "New Custom Role",
        description: "A new custom role for testing",
        color: "purple",
        isCustom: true,
        isActive: true,
        permissionCount: 3,
        userCount: 0,
      });

      // Verify role was created in database
      const createdRole = await Role.findOne({ name: "new-custom-role" });
      expect(createdRole).toBeTruthy();
      expect(createdRole.createdBy.toString()).toBe(testUser._id.toString());

      // Verify audit log was created
      expect(AuditService.logRoleCreated).toHaveBeenCalledWith(
        "new-custom-role",
        expect.any(Object),
        testUser._id,
        expect.any(Object)
      );

      // Verify cache was invalidated
      expect(invalidatePermissionCache).toHaveBeenCalledWith("new-custom-role");
    });

    it("should validate required fields", async () => {
      const response = await request(app)
        .post("/api/roles")
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty(
        "message",
        "Role name and display name are required"
      );
    });

    it("should prevent duplicate role names", async () => {
      const response = await request(app)
        .post("/api/roles")
        .send({
          name: "test-custom-role",
          displayName: "Duplicate Role",
        })
        .expect(409);

      expect(response.body).toHaveProperty("message", "Role already exists");
    });

    it("should validate permissions against available keys", async () => {
      const newRoleData = {
        name: "role-with-invalid-perms",
        displayName: "Role with Invalid Permissions",
        permissions: {
          "dashboard-view-self": true,
          "invalid-permission": true,
          "another-invalid-perm": false,
        },
      };

      const response = await request(app)
        .post("/api/roles")
        .send(newRoleData)
        .expect(201);

      // Should only include valid permissions
      const createdRole = await Role.findOne({
        name: "role-with-invalid-perms",
      });
      const permissions = Object.fromEntries(createdRole.permissions);
      expect(permissions).toHaveProperty("dashboard-view-self", true);
      expect(permissions).not.toHaveProperty("invalid-permission");
      expect(permissions).not.toHaveProperty("another-invalid-perm");
    });
  });

  describe("PUT /api/roles/:name", () => {
    it("should update custom role permissions and metadata", async () => {
      const updateData = {
        displayName: "Updated Test Role",
        description: "Updated description",
        color: "red",
        permissions: {
          "dashboard-view-self": false,
          "tasks-view-team": true,
          "tasks-add": true,
          "tasks-edit": true,
        },
      };

      const response = await request(app)
        .put("/api/roles/test-custom-role")
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        name: "test-custom-role",
        displayName: "Updated Test Role",
        description: "Updated description",
        color: "red",
        isCustom: true,
      });

      // Verify database was updated
      const updatedRole = await Role.findOne({ name: "test-custom-role" });
      expect(updatedRole.displayName).toBe("Updated Test Role");
      expect(updatedRole.permissions.get("tasks-add")).toBe(true);

      // Verify audit log
      expect(AuditService.logPermissionChange).toHaveBeenCalled();

      // Verify cache invalidation
      expect(invalidatePermissionCache).toHaveBeenCalledWith(
        "test-custom-role"
      );
    });

    it("should prevent modification of system role metadata", async () => {
      const response = await request(app)
        .put("/api/roles/admin")
        .send({
          displayName: "Modified Admin",
          description: "Modified description",
          color: "red",
        })
        .expect(400);

      expect(response.body).toHaveProperty(
        "message",
        "Cannot modify display properties of system roles"
      );
    });

    it("should allow permission updates for system roles", async () => {
      const response = await request(app)
        .put("/api/roles/admin")
        .send({
          permissions: {
            "dashboard-view-all": false, // This should be allowed
          },
        })
        .expect(200);

      expect(response.body).toHaveProperty("name", "admin");
    });

    it("should handle non-existent custom roles", async () => {
      const response = await request(app)
        .put("/api/roles/non-existent-role")
        .send({
          displayName: "Updated Role",
        })
        .expect(404);

      expect(response.body).toHaveProperty("message", "Role not found");
    });

    it("should create role document for system roles if not exists", async () => {
      // Ensure no role document exists for 'employee'
      await Role.deleteOne({ name: "employee" });

      const response = await request(app)
        .put("/api/roles/employee")
        .send({
          permissions: {
            "dashboard-view-self": false,
          },
        })
        .expect(200);

      expect(response.body).toHaveProperty("name", "employee");

      // Verify role document was created
      const roleDoc = await Role.findOne({ name: "employee" });
      expect(roleDoc).toBeTruthy();
      expect(roleDoc.isCustom).toBe(false);
    });
  });

  describe("DELETE /api/roles/:name", () => {
    it("should delete custom roles", async () => {
      const response = await request(app)
        .delete("/api/roles/test-custom-role")
        .expect(200);

      expect(response.body).toHaveProperty(
        "message",
        "Role deleted successfully"
      );

      // Verify role was deleted
      const deletedRole = await Role.findOne({ name: "test-custom-role" });
      expect(deletedRole).toBeNull();

      // Verify audit log
      expect(AuditService.logRoleDeletion).toHaveBeenCalledWith(
        "test-custom-role",
        testUser._id,
        expect.any(Object)
      );

      // Verify cache invalidation
      expect(invalidatePermissionCache).toHaveBeenCalledWith(
        "test-custom-role"
      );
    });

    it("should prevent deletion of system roles", async () => {
      const systemRoles = ["admin", "manager", "employee", "client"];

      for (const roleName of systemRoles) {
        const response = await request(app)
          .delete(`/api/roles/${roleName}`)
          .expect(400);

        expect(response.body).toHaveProperty(
          "message",
          "Cannot delete system role"
        );
      }
    });

    it("should prevent deletion of roles with assigned users", async () => {
      // Create a user with the test role
      await createTestUser({
        name: "User with Custom Role",
        email: "user@example.com",
        role: "test-custom-role",
      });

      const response = await request(app)
        .delete("/api/roles/test-custom-role")
        .expect(400);

      expect(response.body).toHaveProperty("message");
      expect(response.body.message).toContain("Cannot delete role");
      expect(response.body).toHaveProperty("userCount", 1);
    });

    it("should handle non-existent roles", async () => {
      const response = await request(app)
        .delete("/api/roles/non-existent-role")
        .expect(404);

      expect(response.body).toHaveProperty("message", "Role not found");
    });
  });

  describe("GET /api/roles/:name/permissions", () => {
    it("should return role permissions with metadata", async () => {
      const response = await request(app)
        .get("/api/roles/test-custom-role/permissions")
        .expect(200);

      expect(response.body).toMatchObject({
        role: "test-custom-role",
        permissions: {
          "dashboard-view-self": true,
          "tasks-view-team": true,
          "tasks-add": false,
        },
        availableActions: expect.any(Array),
        permissionCount: expect.any(Number),
        totalPermissions: expect.any(Number),
      });
    });

    it("should handle non-existent roles", async () => {
      getUserPermissions.mockResolvedValue({});

      const response = await request(app)
        .get("/api/roles/non-existent-role/permissions")
        .expect(404);

      expect(response.body).toHaveProperty("message", "Role not found");
    });
  });

  describe("POST /api/roles/:name/reset", () => {
    it("should reset role to default permissions", async () => {
      const response = await request(app)
        .post("/api/roles/admin/reset")
        .expect(200);

      expect(response.body).toMatchObject({
        message: "Role reset to default permissions",
        role: "admin",
        permissions: PERMISSIONS.admin,
        permissionCount: expect.any(Number),
      });

      // Verify audit log
      expect(AuditService.logPermissionChange).toHaveBeenCalled();

      // Verify cache invalidation
      expect(invalidatePermissionCache).toHaveBeenCalledWith("admin");
    });

    it("should handle roles without default permissions", async () => {
      const response = await request(app)
        .post("/api/roles/non-system-role/reset")
        .expect(404);

      expect(response.body).toHaveProperty(
        "message",
        "No default permissions found for this role"
      );
    });

    it("should create role document if not exists", async () => {
      // Ensure no role document exists
      await Role.deleteOne({ name: "manager" });

      const response = await request(app)
        .post("/api/roles/manager/reset")
        .expect(200);

      expect(response.body).toHaveProperty("role", "manager");

      // Verify role document was created
      const roleDoc = await Role.findOne({ name: "manager" });
      expect(roleDoc).toBeTruthy();
      expect(roleDoc.isCustom).toBe(false);
    });
  });

  describe("GET /api/roles/stats", () => {
    it("should return role usage statistics", async () => {
      const response = await request(app).get("/api/roles/stats").expect(200);

      expect(response.body).toMatchObject({
        totalUsers: expect.any(Number),
        totalRoles: expect.any(Number),
        roleDistribution: expect.any(Array),
        lastUpdated: expect.any(String),
      });

      expect(response.body.roleDistribution).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            _id: expect.any(String),
            count: expect.any(Number),
          }),
        ])
      );
    });
  });

  describe("POST /api/roles/bulk-update", () => {
    it("should update multiple roles permissions", async () => {
      const bulkUpdates = [
        {
          roleName: "test-custom-role",
          permissions: {
            "dashboard-view-self": false,
            "tasks-add": true,
          },
        },
        {
          roleName: "admin",
          permissions: {
            "dashboard-view-all": true,
          },
        },
      ];

      const response = await request(app)
        .post("/api/roles/bulk-update")
        .send({ rolePermissionUpdates: bulkUpdates })
        .expect(200);

      expect(response.body).toMatchObject({
        message: "Bulk permission update completed",
        successful: 2,
        failed: 0,
        results: expect.arrayContaining([
          expect.objectContaining({
            roleName: "test-custom-role",
            success: true,
            updatedPermissions: 2,
          }),
          expect.objectContaining({
            roleName: "admin",
            success: true,
            updatedPermissions: 1,
          }),
        ]),
        errors: [],
      });

      // Verify permissions were updated
      const updatedRole = await Role.findOne({ name: "test-custom-role" });
      expect(updatedRole.permissions.get("dashboard-view-self")).toBe(false);
      expect(updatedRole.permissions.get("tasks-add")).toBe(true);
    });

    it("should handle invalid role updates", async () => {
      const bulkUpdates = [
        {
          roleName: "valid-role",
          permissions: {
            "dashboard-view-self": true,
          },
        },
        {
          roleName: "non-existent-role",
          permissions: {
            "dashboard-view-self": true,
          },
        },
        {
          roleName: "test-custom-role",
          permissions: "invalid-permissions-object",
        },
      ];

      const response = await request(app)
        .post("/api/roles/bulk-update")
        .send({ rolePermissionUpdates: bulkUpdates })
        .expect(200);

      expect(response.body.successful).toBe(1);
      expect(response.body.failed).toBe(2);
      expect(response.body.errors).toHaveLength(2);
    });

    it("should validate request format", async () => {
      const response = await request(app)
        .post("/api/roles/bulk-update")
        .send({ invalidField: "invalid" })
        .expect(400);

      expect(response.body).toHaveProperty(
        "message",
        "Invalid role permission updates"
      );
    });
  });

  describe("Error handling", () => {
    it("should handle database errors in role operations", async () => {
      jest.spyOn(Role, "create").mockRejectedValue(new Error("Database error"));

      const response = await request(app)
        .post("/api/roles")
        .send({
          name: "error-role",
          displayName: "Error Role",
        })
        .expect(500);

      expect(response.body).toHaveProperty("message", "Failed to create role");
    });

    it("should handle audit service errors gracefully", async () => {
      AuditService.logRoleCreated.mockRejectedValue(new Error("Audit error"));

      const response = await request(app)
        .post("/api/roles")
        .send({
          name: "audit-error-role",
          displayName: "Audit Error Role",
        })
        .expect(201);

      // Should still succeed even if audit fails
      expect(response.body).toHaveProperty("name", "audit-error-role");
    });

    it("should handle cache service errors gracefully", async () => {
      invalidatePermissionCache.mockImplementation(() => {
        throw new Error("Cache error");
      });

      const response = await request(app)
        .post("/api/roles")
        .send({
          name: "cache-error-role",
          displayName: "Cache Error Role",
        })
        .expect(201);

      // Should still succeed even if cache invalidation fails
      expect(response.body).toHaveProperty("name", "cache-error-role");
    });
  });
});
