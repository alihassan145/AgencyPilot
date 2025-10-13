const {
  requirePermission,
  getUserPermissions,
  hasPermission,
  getScopeLevel,
  buildScopeQuery,
  checkMultiplePermissions,
  getAvailableActions,
  canAccessClientData,
  canAccessProjectData,
  buildClientScopeQuery,
  invalidatePermissionCache,
  PERMISSIONS,
} = require("../../middleware/permissions");
const { Role } = require("../../models/Role");
const { User } = require("../../models/User");
const { AuditService } = require("../../services/audit.service");
const { cacheService } = require("../../services/cache.service");

// Mock dependencies
jest.mock("../../services/audit.service");
jest.mock("../../services/cache.service");
jest.mock("../../middleware/securityMonitoring");

describe("Permission Middleware", () => {
  let testUser, testRole, mockReq, mockRes, mockNext;

  beforeEach(async () => {
    // Create test user and role
    testUser = await createTestUser({
      name: "Test User",
      email: "test@example.com",
      role: "employee",
    });

    testRole = await createTestRole({
      name: "employee",
      permissions: {
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
      },
    });

    // Mock Express objects
    mockReq = {
      user: { id: testUser._id.toString(), role: "employee" },
      originalUrl: "/api/test",
      method: "GET",
      ip: "127.0.0.1",
      get: jest.fn().mockReturnValue("test-user-agent"),
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    mockNext = jest.fn();

    // Reset mocks
    jest.clearAllMocks();
    cacheService.get.mockReturnValue(null);
    cacheService.set.mockReturnValue(true);
    cacheService.delete.mockReturnValue(true);
  });

  describe("getUserPermissions", () => {
    it("should return permissions from cache if available", async () => {
      const cachedPerms = { "dashboard-view-self": true };
      cacheService.get.mockReturnValue(cachedPerms);

      const result = await getUserPermissions("employee");

      expect(result).toEqual(cachedPerms);
      expect(cacheService.get).toHaveBeenCalledWith("permissions:employee");
    });

    it("should merge base permissions with database permissions", async () => {
      const result = await getUserPermissions("employee");

      expect(result).toEqual(
        expect.objectContaining({
          "dashboard-view-self": true,
          "tasks-view-self": true,
          "tasks-add": false,
        })
      );
      expect(cacheService.set).toHaveBeenCalled();
    });

    it("should return base permissions if no database role exists", async () => {
      const result = await getUserPermissions("admin");

      expect(result).toEqual(PERMISSIONS.admin);
    });

    it("should handle invalid role gracefully", async () => {
      const result = await getUserPermissions("invalid-role");

      expect(result).toEqual({});
    });
  });

  describe("hasPermission", () => {
    it("should return true for granted permissions", async () => {
      const result = await hasPermission("employee", "dashboard-view-self");

      expect(result).toBe(true);
    });

    it("should return false for denied permissions", async () => {
      const result = await hasPermission("employee", "tasks-add");

      expect(result).toBe(false);
    });

    it("should return false for non-existent permissions", async () => {
      const result = await hasPermission("employee", "non-existent-permission");

      expect(result).toBe(false);
    });
  });

  describe("requirePermission middleware", () => {
    it("should call next() for users with required permission", async () => {
      const middleware = requirePermission("dashboard-view-self");

      await middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it("should return 403 for users without required permission", async () => {
      const middleware = requirePermission("tasks-add");

      await middleware(mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: "Access denied",
        message: "Insufficient permissions for tasks-add",
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it("should log access attempts and trigger security monitoring", async () => {
      const middleware = requirePermission("tasks-add");

      await middleware(mockReq, mockRes, mockNext);

      expect(AuditService.logAccessAttempt).toHaveBeenCalledWith(
        testUser._id.toString(),
        "/api/test",
        "tasks-add",
        false,
        mockReq
      );
      expect(AuditService.detectSecurityThreats).toHaveBeenCalled();
    });

    it("should handle errors gracefully", async () => {
      const middleware = requirePermission("dashboard-view-self");
      mockReq.user = null; // Simulate error condition

      await middleware(mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe("getScopeLevel", () => {
    it('should return "all" for admin users', async () => {
      const result = await getScopeLevel("admin", "dashboard");

      expect(result).toBe("all");
    });

    it('should return "team" for manager users', async () => {
      const result = await getScopeLevel("manager", "dashboard");

      expect(result).toBe("team");
    });

    it('should return "self" for employee users', async () => {
      const result = await getScopeLevel("employee", "dashboard");

      expect(result).toBe("self");
    });

    it('should return "none" for users without view permissions', async () => {
      const result = await getScopeLevel("client", "team");

      expect(result).toBe("none");
    });
  });

  describe("buildScopeQuery", () => {
    let manager, employee1, employee2;

    beforeEach(async () => {
      manager = await createTestUser({
        name: "Manager",
        email: "manager@example.com",
        role: "manager",
      });

      employee1 = await createTestUser({
        name: "Employee 1",
        email: "emp1@example.com",
        role: "employee",
        reportingManagers: [manager._id],
      });

      employee2 = await createTestUser({
        name: "Employee 2",
        email: "emp2@example.com",
        role: "employee",
        reportingManagers: [manager._id],
      });
    });

    it("should return base query for admin users", async () => {
      const adminUser = { role: "admin", id: "admin-id" };
      const baseQuery = { status: "active" };

      const result = await buildScopeQuery(adminUser, "dashboard", baseQuery);

      expect(result).toEqual(baseQuery);
    });

    it("should build team query for managers", async () => {
      const managerUser = {
        role: "manager",
        id: manager._id.toString(),
      };

      const result = await buildScopeQuery(managerUser, "dashboard", {});

      expect(result).toHaveProperty("$or");
      expect(result.$or).toEqual(
        expect.arrayContaining([
          { user: { $in: expect.any(Array) } },
          { assignedTo: { $in: expect.any(Array) } },
          { createdBy: { $in: expect.any(Array) } },
          { reportingManager: manager._id.toString() },
          { _id: { $in: expect.any(Array) } },
        ])
      );
    });

    it("should build self query for employees", async () => {
      const employeeUser = {
        role: "employee",
        id: employee1._id.toString(),
      };

      const result = await buildScopeQuery(employeeUser, "dashboard", {});

      expect(result).toHaveProperty("$or");
      expect(result.$or).toEqual(
        expect.arrayContaining([
          { user: employee1._id.toString() },
          { assignedTo: employee1._id.toString() },
          { createdBy: employee1._id.toString() },
          { _id: employee1._id.toString() },
        ])
      );
    });

    it("should build client-specific query for client users", async () => {
      const clientUser = {
        role: "client",
        id: "client-user-id",
        client: "client-id",
        clientProjects: [
          { projectId: "project-1", isActive: true },
          { projectId: "project-2", isActive: false },
        ],
      };

      const result = await buildScopeQuery(clientUser, "tasks", {});

      expect(result).toHaveProperty("$or");
      expect(result.$or).toEqual(
        expect.arrayContaining([
          { user: "client-user-id" },
          { client: "client-id" },
          { assignedTo: "client-user-id" },
          { _id: "client-user-id" },
          { projectId: { $in: ["project-1"] } },
        ])
      );
    });

    it("should return null query for users with no access", async () => {
      const noAccessUser = { role: "client", id: "client-id" };

      const result = await buildScopeQuery(noAccessUser, "team", {});

      expect(result).toHaveProperty("_id", null);
    });
  });

  describe("checkMultiplePermissions", () => {
    it("should check multiple permissions correctly", async () => {
      const permissions = [
        "dashboard-view-self",
        "tasks-view-self",
        "tasks-add",
      ];

      const result = await checkMultiplePermissions("employee", permissions);

      expect(result).toEqual({
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
      });
    });

    it("should handle empty permission array", async () => {
      const result = await checkMultiplePermissions("employee", []);

      expect(result).toEqual({});
    });
  });

  describe("getAvailableActions", () => {
    it("should return available actions for a resource", async () => {
      const result = await getAvailableActions("admin", "tasks");

      // Check that the result contains the expected actions
      const actionNames = result.map((action) =>
        typeof action === "object" ? action.action : action
      );

      expect(actionNames).toEqual(
        expect.arrayContaining(["view", "add", "edit", "delete", "export"])
      );
    });

    it("should include scoped view permissions", async () => {
      const result = await getAvailableActions("employee", "dashboard");

      expect(result).toEqual(
        expect.arrayContaining([{ action: "view", scopes: ["self"] }])
      );
    });

    it("should return empty array for no permissions", async () => {
      const result = await getAvailableActions("client", "team");

      expect(result).toEqual([]);
    });
  });

  describe("canAccessClientData", () => {
    it("should allow admin access to any client data", () => {
      const adminUser = { role: "admin" };

      const result = canAccessClientData(adminUser, "any-client-id");

      expect(result).toBe(true);
    });

    it("should allow client access to their own data", () => {
      const clientUser = {
        role: "client",
        client: "client-123",
      };

      const result = canAccessClientData(clientUser, "client-123");

      expect(result).toBe(true);
    });

    it("should deny client access to other client data", () => {
      const clientUser = {
        role: "client",
        client: "client-123",
      };

      const result = canAccessClientData(clientUser, "client-456");

      expect(result).toBe(false);
    });

    it("should deny employee access to client data", () => {
      const employeeUser = { role: "employee" };

      const result = canAccessClientData(employeeUser, "client-123");

      expect(result).toBe(false);
    });
  });

  describe("canAccessProjectData", () => {
    it("should allow admin access to any project", () => {
      const adminUser = { role: "admin" };

      const result = canAccessProjectData(adminUser, "any-project");

      expect(result).toBe(true);
    });

    it("should allow manager access to any project", () => {
      const managerUser = { role: "manager" };

      const result = canAccessProjectData(managerUser, "any-project");

      expect(result).toBe(true);
    });

    it("should allow client access to their active projects", () => {
      const clientUser = {
        role: "client",
        clientProjects: [
          { projectId: "project-1", isActive: true },
          { projectId: "project-2", isActive: false },
        ],
      };

      expect(canAccessProjectData(clientUser, "project-1")).toBe(true);
      expect(canAccessProjectData(clientUser, "project-2")).toBe(false);
      expect(canAccessProjectData(clientUser, "project-3")).toBe(false);
    });

    it("should deny employee access to project data", () => {
      const employeeUser = { role: "employee" };

      const result = canAccessProjectData(employeeUser, "project-1");

      expect(result).toBe(false);
    });
  });

  describe("buildClientScopeQuery", () => {
    it("should return base query for admin users", () => {
      const adminUser = { role: "admin" };
      const baseQuery = { status: "active" };

      const result = buildClientScopeQuery(adminUser, baseQuery);

      expect(result).toEqual(baseQuery);
    });

    it("should build client-specific query", () => {
      const clientUser = {
        role: "client",
        client: "client-123",
        clientProjects: [
          { projectId: "project-1", isActive: true },
          { projectId: "project-2", isActive: false },
        ],
      };

      const result = buildClientScopeQuery(clientUser, {});

      expect(result).toEqual({
        client: "client-123",
        projectId: { $in: ["project-1"] },
      });
    });

    it("should handle client without projects", () => {
      const clientUser = {
        role: "client",
        client: "client-123",
      };

      const result = buildClientScopeQuery(clientUser, {});

      expect(result).toEqual({
        client: "client-123",
      });
    });
  });

  describe("invalidatePermissionCache", () => {
    it("should invalidate specific role cache", () => {
      invalidatePermissionCache("employee");

      expect(cacheService.delete).toHaveBeenCalledWith("permissions:employee");
    });

    it("should invalidate all permission caches when no role specified", () => {
      invalidatePermissionCache();

      expect(cacheService.invalidatePattern).toHaveBeenCalledWith(
        "permissions:*"
      );
    });
  });

  describe("Error handling", () => {
    it("should handle database errors gracefully in getUserPermissions", async () => {
      // Mock database error with proper chaining
      const mockQuery = {
        select: jest.fn().mockRejectedValue(new Error("Database error")),
      };
      jest.spyOn(Role, "findOne").mockReturnValue(mockQuery);

      const result = await getUserPermissions("employee");

      expect(result).toEqual(PERMISSIONS.employee || {});
    });

    it("should handle cache errors gracefully", async () => {
      cacheService.get.mockImplementation(() => {
        throw new Error("Cache error");
      });

      const result = await getUserPermissions("employee");

      expect(result).toBeDefined();
    });
  });
});
