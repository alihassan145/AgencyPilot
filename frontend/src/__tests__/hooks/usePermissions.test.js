import { renderHook, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { usePermissions } from "../../hooks/usePermissions";
import { AuthContext } from "../../context/AuthContext";
import { server } from "../setup";
import { http, HttpResponse } from "msw";

// Mock AuthContext provider
const createAuthWrapper = (user = null) => {
  return ({ children }) => (
    <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>
  );
};

describe("usePermissions Hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Basic functionality", () => {
    it("should initialize with loading state", () => {
      const wrapper = createAuthWrapper(createMockUser());
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.loading).toBe(true);
      expect(result.current.serverPerms).toBe(null);
      expect(result.current.error).toBe(null);
    });

    it("should load permissions from server", async () => {
      const mockUser = createMockUser({ role: "employee" });
      const wrapper = createAuthWrapper(mockUser);

      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.serverPerms).toEqual({
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
        "team-view-all": false,
      });
      expect(result.current.userRole).toBe("employee");
      expect(result.current.error).toBe(null);
    });

    it("should handle API errors gracefully", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return new HttpResponse(null, { status: 500 });
        })
      );

      const wrapper = createAuthWrapper(createMockUser());
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.serverPerms).toBe(null);
    });

    it("should refetch permissions when user role changes", async () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result, rerender } = renderHook(() => usePermissions(), {
        wrapper,
      });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.userRole).toBe("employee");

      // Change user role
      const newWrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      rerender({ wrapper: newWrapper });

      await waitFor(() => {
        expect(result.current.userRole).toBe("manager");
      });
    });

    it("should default to client role when no user", () => {
      const wrapper = createAuthWrapper(null);
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.userRole).toBe("client");
    });
  });

  describe("Permission checking", () => {
    let result;

    beforeEach(async () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const hook = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(hook.result.current.loading).toBe(false);
      });

      result = hook.result;
    });

    describe("hasPerm", () => {
      it("should return true for granted permissions", () => {
        expect(result.current.hasPerm("dashboard-view-self")).toBe(true);
        expect(result.current.hasPerm("tasks-view-self")).toBe(true);
      });

      it("should return false for denied permissions", () => {
        expect(result.current.hasPerm("tasks-add")).toBe(false);
        expect(result.current.hasPerm("team-view-all")).toBe(false);
      });

      it("should return false for non-existent permissions", () => {
        expect(result.current.hasPerm("non-existent-permission")).toBe(false);
      });

      it("should handle view aliases correctly", () => {
        // Mock permissions with view scopes
        server.use(
          http.get("/api/permissions/my", () => {
            return HttpResponse.json({
              permissions: {
                "dashboard-view-all": true,
                "tasks-view-team": true,
                "reports-view-self": true,
              },
            });
          })
        );

        // Re-render to get new permissions
        const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
        const { result: newResult } = renderHook(() => usePermissions(), {
          wrapper,
        });

        waitFor(() => {
          expect(newResult.current.hasPerm("dashboard-view")).toBe(true); // Has dashboard-view-all
          expect(newResult.current.hasPerm("tasks-view")).toBe(true); // Has tasks-view-team
          expect(newResult.current.hasPerm("reports-view")).toBe(true); // Has reports-view-self
          expect(newResult.current.hasPerm("clients-view")).toBe(false); // No client view permissions
        });
      });

      it("should handle settings aliases correctly", () => {
        server.use(
          http.get("/api/permissions/my", () => {
            return HttpResponse.json({
              permissions: {
                "settings-manage-roles": true,
              },
            });
          })
        );

        const wrapper = createAuthWrapper(createMockUser({ role: "admin" }));
        const { result: newResult } = renderHook(() => usePermissions(), {
          wrapper,
        });

        waitFor(() => {
          expect(newResult.current.hasPerm("settings-view")).toBe(true); // Should expand to settings-manage-roles
        });
      });
    });

    describe("hasAllPerms and hasAnyPerm", () => {
      it("should check multiple permissions with hasAllPerms", () => {
        expect(
          result.current.hasAllPerms(["dashboard-view-self", "tasks-view-self"])
        ).toBe(true);
        expect(
          result.current.hasAllPerms(["dashboard-view-self", "tasks-add"])
        ).toBe(false);
        expect(result.current.hasAllPerms([])).toBe(true); // Empty array should return true
      });

      it("should check multiple permissions with hasAnyPerm", () => {
        expect(
          result.current.hasAnyPerm(["dashboard-view-self", "tasks-add"])
        ).toBe(true);
        expect(result.current.hasAnyPerm(["tasks-add", "team-view-all"])).toBe(
          false
        );
        expect(result.current.hasAnyPerm([])).toBe(false); // Empty array should return false
      });
    });

    describe("checkMultiplePermissions", () => {
      it("should check multiple permissions via API", async () => {
        server.use(
          http.post("/api/permissions/check", async ({ request }) => {
            const body = await request.json();
            const results = {};
            body.permissions.forEach((perm) => {
              results[perm] =
                perm === "dashboard-view-self" || perm === "tasks-view-self";
            });
            return HttpResponse.json({ results });
          })
        );

        const results = await result.current.checkMultiplePermissions([
          "dashboard-view-self",
          "tasks-view-self",
          "tasks-add",
        ]);

        expect(results).toEqual({
          "dashboard-view-self": true,
          "tasks-view-self": true,
          "tasks-add": false,
        });
      });

      it("should fallback to local checking on API error", async () => {
        server.use(
          http.post("/api/permissions/check", () => {
            return new HttpResponse(null, { status: 500 });
          })
        );

        const results = await result.current.checkMultiplePermissions([
          "dashboard-view-self",
          "tasks-add",
        ]);

        expect(results).toEqual({
          "dashboard-view-self": true,
          "tasks-add": false,
        });
      });
    });
  });

  describe("Scope and access level helpers", () => {
    it("should return correct view scopes", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: {
              "dashboard-view-all": true,
              "tasks-view-team": true,
              "reports-view-self": true,
            },
          });
        })
      );

      const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.getServerViewScopes("dashboard")).toEqual(["All"]);
      expect(result.current.getServerViewScopes("tasks")).toEqual(["Team"]);
      expect(result.current.getServerViewScopes("reports")).toEqual(["Self"]);
      expect(result.current.getServerViewScopes("clients")).toEqual([]);
    });

    it("should return correct access levels", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: {
              "dashboard-view-all": true,
              "tasks-view-team": true,
              "reports-view-self": true,
            },
          });
        })
      );

      const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.getAccessLevel("dashboard")).toBe("all");
      expect(result.current.getAccessLevel("tasks")).toBe("team");
      expect(result.current.getAccessLevel("reports")).toBe("self");
      expect(result.current.getAccessLevel("clients")).toBe("none");
    });

    it("should return available actions for resources", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: {
              "tasks-view-self": true,
              "tasks-add": true,
              "tasks-edit": false,
              "tasks-delete": false,
              "tasks-export": true,
            },
          });
        })
      );

      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const actions = result.current.getAvailableActions("tasks");
      expect(actions).toContain("view");
      expect(actions).toContain("add");
      expect(actions).toContain("export");
      expect(actions).not.toContain("edit");
      expect(actions).not.toContain("delete");
    });
  });

  describe("CRUD operation helpers", () => {
    beforeEach(() => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: {
              "tasks-view-self": true,
              "tasks-add": true,
              "tasks-edit": false,
              "tasks-delete": false,
              "tasks-export": true,
            },
          });
        })
      );
    });

    it("should check CRUD permissions correctly", async () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.canCreate("tasks")).toBe(true);
      expect(result.current.canRead("tasks", "self")).toBe(true);
      expect(result.current.canRead("tasks", "team")).toBe(false);
      expect(result.current.canUpdate("tasks")).toBe(false);
      expect(result.current.canDelete("tasks")).toBe(false);
      expect(result.current.canExport("tasks")).toBe(true);
    });
  });

  describe("Role checking helpers", () => {
    it("should identify admin role correctly", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "admin" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.isAdmin()).toBe(true);
      expect(result.current.isManager()).toBe(false);
      expect(result.current.isEmployee()).toBe(false);
      expect(result.current.isClient()).toBe(false);
    });

    it("should identify manager role correctly", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.isAdmin()).toBe(false);
      expect(result.current.isManager()).toBe(true);
      expect(result.current.isEmployee()).toBe(false);
      expect(result.current.isClient()).toBe(false);
    });

    it("should identify employee role correctly", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.isAdmin()).toBe(false);
      expect(result.current.isManager()).toBe(false);
      expect(result.current.isEmployee()).toBe(true);
      expect(result.current.isClient()).toBe(false);
    });

    it("should identify client role correctly", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "client" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.isAdmin()).toBe(false);
      expect(result.current.isManager()).toBe(false);
      expect(result.current.isEmployee()).toBe(false);
      expect(result.current.isClient()).toBe(true);
    });
  });

  describe("Permission summary and stats", () => {
    it("should calculate permission summary correctly", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: {
              "dashboard-view-self": true,
              "tasks-view-self": true,
              "tasks-add": false,
              "tasks-edit": false,
              "tasks-delete": false,
            },
            permissionCount: 2,
            totalPermissions: 5,
          });
        })
      );

      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const summary = result.current.getPermissionSummary();
      expect(summary).toEqual({
        total: 5,
        granted: 2,
        denied: 3,
        percentage: 40,
      });
    });

    it("should handle empty permissions gracefully", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: {},
          });
        })
      );

      const wrapper = createAuthWrapper(createMockUser({ role: "client" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const summary = result.current.getPermissionSummary();
      expect(summary).toEqual({
        total: 0,
        granted: 0,
        denied: 0,
        percentage: 0,
      });
    });

    it("should return null summary when no server permissions", () => {
      const wrapper = createAuthWrapper(createMockUser());
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.getPermissionSummary()).toBe(null);
    });
  });

  describe("Legacy notification helpers", () => {
    it("should provide legacy notification permissions for admin", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "admin" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.canCreateNotification()).toBe(true);
      expect(result.current.canEditNotification()).toBe(true);
      expect(result.current.canDeleteNotification()).toBe(true);
      expect(result.current.canExportNotifications()).toBe(true);
      expect(result.current.notificationViewScopes()).toEqual([
        "All",
        "Team",
        "Self",
      ]);
    });

    it("should provide legacy notification permissions for manager", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.canCreateNotification()).toBe(true);
      expect(result.current.canEditNotification()).toBe(true);
      expect(result.current.canDeleteNotification()).toBe(false);
      expect(result.current.canExportNotifications()).toBe(false);
      expect(result.current.notificationViewScopes()).toEqual(["Team", "Self"]);
    });

    it("should provide legacy notification permissions for employee", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.canCreateNotification()).toBe(true);
      expect(result.current.canEditNotification()).toBe(false);
      expect(result.current.canDeleteNotification()).toBe(false);
      expect(result.current.canExportNotifications()).toBe(false);
      expect(result.current.notificationViewScopes()).toEqual(["Self"]);
    });

    it("should provide legacy notification permissions for client", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "client" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.canCreateNotification()).toBe(false);
      expect(result.current.canEditNotification()).toBe(false);
      expect(result.current.canDeleteNotification()).toBe(false);
      expect(result.current.canExportNotifications()).toBe(false);
      expect(result.current.notificationViewScopes()).toEqual(["Self"]);
    });

    it("should handle generic legacy permission checking", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.hasPermission("notifications", "add")).toBe(true);
      expect(result.current.hasPermission("notifications", "edit")).toBe(true);
      expect(result.current.hasPermission("notifications", "delete")).toBe(
        false
      );
      expect(result.current.hasPermission("nonexistent", "add")).toBe(false);
    });

    it("should handle view scope checking", () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "manager" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.canViewScope("notifications", "Team")).toBe(true);
      expect(result.current.canViewScope("notifications", "Self")).toBe(true);
      expect(result.current.canViewScope("notifications", "All")).toBe(false);
    });
  });

  describe("Error handling and edge cases", () => {
    it("should handle malformed API responses", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json("invalid json response");
        })
      );

      const wrapper = createAuthWrapper(createMockUser());
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.serverPerms).toEqual("invalid json response");
      expect(result.current.error).toBe(null);
    });

    it("should handle network timeouts", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return new Promise(() => {}); // Never resolves
        })
      );

      const wrapper = createAuthWrapper(createMockUser());
      const { result } = renderHook(() => usePermissions(), { wrapper });

      // Should remain in loading state
      expect(result.current.loading).toBe(true);
    });

    it("should handle component unmounting during API call", async () => {
      const wrapper = createAuthWrapper(createMockUser());
      const { result, unmount } = renderHook(() => usePermissions(), {
        wrapper,
      });

      expect(result.current.loading).toBe(true);

      // Unmount before API call completes
      unmount();

      // Should not cause any errors or state updates
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    it("should handle undefined user gracefully", () => {
      const wrapper = createAuthWrapper(undefined);
      const { result } = renderHook(() => usePermissions(), { wrapper });

      expect(result.current.userRole).toBe("client");
      expect(result.current.user).toBeUndefined();
    });

    it("should handle null permissions from server", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({ permissions: null });
        })
      );

      const wrapper = createAuthWrapper(createMockUser());
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.serverPerms).toBe(null);
      expect(result.current.hasPerm("any-permission")).toBe(false);
    });
  });

  describe("Backward compatibility", () => {
    it("should maintain anyPerm alias", async () => {
      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.anyPerm).toBe(result.current.hasAnyPerm);
      expect(result.current.anyPerm(["dashboard-view-self", "tasks-add"])).toBe(
        true
      );
    });

    it("should handle legacy response format", async () => {
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            "dashboard-view-self": true,
            "tasks-view-self": true,
            "tasks-add": false,
          });
        })
      );

      const wrapper = createAuthWrapper(createMockUser({ role: "employee" }));
      const { result } = renderHook(() => usePermissions(), { wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.serverPerms).toEqual({
        "dashboard-view-self": true,
        "tasks-view-self": true,
        "tasks-add": false,
      });
    });
  });
});
