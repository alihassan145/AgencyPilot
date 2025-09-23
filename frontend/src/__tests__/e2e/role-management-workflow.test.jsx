import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import App from "../../App";
import { AuthContext } from "../../context/AuthContext";
import { server } from "../setup";
import { http, HttpResponse } from "msw";

// Mock store
const createMockStore = () => {
  return configureStore({
    reducer: {
      auth: (state = { user: null, isAuthenticated: false }, action) => state,
      dashboard: (state = {}, action) => state,
      notifications: (state = { notifications: [] }, action) => state,
      tasks: (state = { tasks: [] }, action) => state,
      clients: (state = { clients: [] }, action) => state,
      leaves: (state = { leaves: [] }, action) => state,
      attendance: (state = { attendance: [] }, action) => state,
      payroll: (state = { payroll: [] }, action) => state,
      reports: (state = { reports: [] }, action) => state,
      leads: (state = { leads: [] }, action) => state,
    },
  });
};

// Test wrapper
const TestWrapper = ({ children, user = null }) => {
  const store = createMockStore();

  return (
    <Provider store={store}>
      <BrowserRouter>
        <AuthContext.Provider value={{ user, isAuthenticated: !!user }}>
          {children}
        </AuthContext.Provider>
      </BrowserRouter>
    </Provider>
  );
};

describe("Role Management E2E Workflow", () => {
  let user;

  beforeEach(() => {
    vi.clearAllMocks();
    user = userEvent.setup();

    // Setup default API responses
    server.use(
      http.get("/api/auth/me", () => {
        return HttpResponse.json(createMockUser({ role: "admin" }));
      }),

      http.get("/api/permissions/my", () => {
        return HttpResponse.json({
          permissions: createMockPermissions({
            "settings-manage-roles": true,
            "team-view-all": true,
            "dashboard-view-all": true,
          }),
        });
      }),

      http.get("/api/roles", () => {
        return HttpResponse.json([
          createMockRole({
            name: "admin",
            displayName: "Administrator",
            isCustom: false,
          }),
          createMockRole({
            name: "manager",
            displayName: "Manager",
            isCustom: false,
          }),
          createMockRole({
            name: "employee",
            displayName: "Employee",
            isCustom: false,
          }),
          createMockRole({
            name: "client",
            displayName: "Client",
            isCustom: false,
          }),
        ]);
      }),

      http.get("/api/roles/:name/permissions", ({ params }) => {
        const rolePermissions = {
          admin: createMockPermissions({
            "dashboard-view-all": true,
            "team-view-all": true,
            "settings-manage-roles": true,
            "tasks-add": true,
            "tasks-edit": true,
            "tasks-delete": true,
          }),
          manager: createMockPermissions({
            "dashboard-view-team": true,
            "team-view-team": true,
            "tasks-add": true,
            "tasks-edit": true,
            "tasks-delete": false,
          }),
          employee: createMockPermissions({
            "dashboard-view-self": true,
            "tasks-view-self": true,
            "tasks-add": false,
            "tasks-edit": false,
            "tasks-delete": false,
          }),
        };

        return HttpResponse.json({
          role: params.name,
          permissions: rolePermissions[params.name] || {},
          permissionCount: Object.values(
            rolePermissions[params.name] || {}
          ).filter((p) => p).length,
          totalPermissions: Object.keys(rolePermissions[params.name] || {})
            .length,
        });
      })
    );
  });

  describe("Complete Role Management Workflow", () => {
    it("should complete full admin role management workflow", async () => {
      const adminUser = createMockUser({ role: "admin", name: "Admin User" });

      render(
        <TestWrapper user={adminUser}>
          <App />
        </TestWrapper>
      );

      // Step 1: Navigate to role management
      await waitFor(() => {
        expect(screen.getByText("Admin User")).toBeInTheDocument();
      });

      // Click on Settings/Admin menu
      const settingsMenu = await screen.findByText(/Settings/i);
      await user.click(settingsMenu);

      // Navigate to Role Management
      const roleManagementLink = await screen.findByText(/Role Management/i);
      await user.click(roleManagementLink);

      // Step 2: Verify role management page loads
      await waitFor(() => {
        expect(
          screen.getByText(/Manage user roles and permissions/i)
        ).toBeInTheDocument();
        expect(screen.getByText("Administrator")).toBeInTheDocument();
        expect(screen.getByText("Manager")).toBeInTheDocument();
        expect(screen.getByText("Employee")).toBeInTheDocument();
      });

      // Step 3: Create a new custom role
      server.use(
        http.post("/api/roles", async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({
            name: body.name,
            displayName: body.displayName,
            description: body.description,
            color: body.color,
            isCustom: true,
            isActive: true,
            permissionCount: Object.values(body.permissions || {}).filter(
              (p) => p
            ).length,
            totalPermissions: Object.keys(body.permissions || {}).length,
            userCount: 0,
          });
        })
      );

      const createRoleButton = screen.getByText(/Create Role/i);
      await user.click(createRoleButton);

      // Fill out the create role form
      await waitFor(() => {
        expect(screen.getByText(/Create New Role/i)).toBeInTheDocument();
      });

      const roleNameInput = screen.getByLabelText(/Role Name/i);
      const displayNameInput = screen.getByLabelText(/Display Name/i);
      const descriptionInput = screen.getByLabelText(/Description/i);

      await user.type(roleNameInput, "project-manager");
      await user.type(displayNameInput, "Project Manager");
      await user.type(
        descriptionInput,
        "Manages specific projects and team members"
      );

      // Set some permissions
      const dashboardPermission = screen.getByTestId(
        "permission-dashboard-view-team"
      );
      const tasksPermission = screen.getByTestId("permission-tasks-add");

      await user.click(dashboardPermission);
      await user.click(tasksPermission);

      // Submit the form
      const createButton = screen.getByRole("button", { name: /Create/i });
      await user.click(createButton);

      // Step 4: Verify role was created
      await waitFor(() => {
        expect(screen.queryByText(/Create New Role/i)).not.toBeInTheDocument();
      });

      // Update the roles list to include the new role
      server.use(
        http.get("/api/roles", () => {
          return HttpResponse.json([
            createMockRole({
              name: "admin",
              displayName: "Administrator",
              isCustom: false,
            }),
            createMockRole({
              name: "manager",
              displayName: "Manager",
              isCustom: false,
            }),
            createMockRole({
              name: "employee",
              displayName: "Employee",
              isCustom: false,
            }),
            createMockRole({
              name: "client",
              displayName: "Client",
              isCustom: false,
            }),
            createMockRole({
              name: "project-manager",
              displayName: "Project Manager",
              description: "Manages specific projects and team members",
              isCustom: true,
              userCount: 0,
            }),
          ]);
        })
      );

      // Refresh the page or trigger a re-fetch
      const refreshButton = screen.getByTestId("refresh-roles");
      await user.click(refreshButton);

      await waitFor(() => {
        expect(screen.getByText("Project Manager")).toBeInTheDocument();
        expect(
          screen.getByText("Manages specific projects and team members")
        ).toBeInTheDocument();
      });

      // Step 5: Edit the newly created role
      server.use(
        http.put("/api/roles/project-manager", async ({ request }) => {
          const body = await request.json();
          return HttpResponse.json({
            name: "project-manager",
            displayName: body.displayName || "Project Manager",
            description:
              body.description || "Manages specific projects and team members",
            color: body.color || "blue",
            isCustom: true,
            permissions: body.permissions || {},
          });
        })
      );

      const editButton = screen.getByTestId("edit-role-project-manager");
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText(/Edit Role/i)).toBeInTheDocument();
      });

      // Modify the description
      const editDescriptionInput = screen.getByLabelText(/Description/i);
      await user.clear(editDescriptionInput);
      await user.type(
        editDescriptionInput,
        "Updated: Manages projects and coordinates with teams"
      );

      // Add more permissions
      const teamPermission = screen.getByTestId("permission-team-view-team");
      await user.click(teamPermission);

      // Save changes
      const saveButton = screen.getByRole("button", { name: /Save Changes/i });
      await user.click(saveButton);

      // Step 6: Verify changes were saved
      await waitFor(() => {
        expect(screen.queryByText(/Edit Role/i)).not.toBeInTheDocument();
      });

      // Step 7: Test permission matrix functionality
      const viewPermissionsButton = screen.getByTestId(
        "view-permissions-project-manager"
      );
      await user.click(viewPermissionsButton);

      await waitFor(() => {
        expect(screen.getByText(/Permission Matrix/i)).toBeInTheDocument();
      });

      // Test bulk permission operations
      const enableAllTasksButton = screen.getByTestId("enable-all-tasks");
      await user.click(enableAllTasksButton);

      await waitFor(() => {
        expect(screen.getByTestId("permission-tasks-view-team")).toHaveClass(
          /enabled|granted|true/
        );
        expect(screen.getByTestId("permission-tasks-edit")).toHaveClass(
          /enabled|granted|true/
        );
      });

      // Save the permission changes
      const savePermissionsButton = screen.getByText(/Save Changes/i);
      await user.click(savePermissionsButton);

      await waitFor(() => {
        expect(
          screen.getByText(/Permissions updated successfully/i)
        ).toBeInTheDocument();
      });

      // Close permission matrix
      const closeButton = screen.getByRole("button", { name: /Close/i });
      await user.click(closeButton);

      // Step 8: Test role comparison
      const compareRolesButton = screen.getByText(/Compare Roles/i);
      await user.click(compareRolesButton);

      await waitFor(() => {
        expect(screen.getByText(/Role Comparison/i)).toBeInTheDocument();
      });

      // Select roles to compare
      const managerCheckbox = screen.getByTestId("compare-role-manager");
      const projectManagerCheckbox = screen.getByTestId(
        "compare-role-project-manager"
      );

      await user.click(managerCheckbox);
      await user.click(projectManagerCheckbox);

      const compareButton = screen.getByRole("button", {
        name: /Compare Selected/i,
      });
      await user.click(compareButton);

      await waitFor(() => {
        expect(screen.getByText(/Comparison Results/i)).toBeInTheDocument();
        expect(screen.getByText(/Manager/i)).toBeInTheDocument();
        expect(screen.getByText(/Project Manager/i)).toBeInTheDocument();
      });

      // Close comparison
      const closeComparisonButton = screen.getByRole("button", {
        name: /Close/i,
      });
      await user.click(closeComparisonButton);

      // Step 9: Test role analytics
      const analyticsButton = screen.getByText(/Role Analytics/i);
      await user.click(analyticsButton);

      await waitFor(() => {
        expect(screen.getByText(/Role Usage Statistics/i)).toBeInTheDocument();
        expect(screen.getByText(/Permission Coverage/i)).toBeInTheDocument();
      });

      // Step 10: Test role deletion (should show warning for roles with users)
      server.use(
        http.delete("/api/roles/project-manager", () => {
          return HttpResponse.json({
            success: false,
            error: "Cannot delete role. 2 users are assigned to this role.",
            userCount: 2,
          });
        })
      );

      // First, simulate assigning users to the role
      server.use(
        http.get("/api/roles", () => {
          return HttpResponse.json([
            createMockRole({
              name: "admin",
              displayName: "Administrator",
              isCustom: false,
            }),
            createMockRole({
              name: "manager",
              displayName: "Manager",
              isCustom: false,
            }),
            createMockRole({
              name: "employee",
              displayName: "Employee",
              isCustom: false,
            }),
            createMockRole({
              name: "client",
              displayName: "Client",
              isCustom: false,
            }),
            createMockRole({
              name: "project-manager",
              displayName: "Project Manager",
              isCustom: true,
              userCount: 2, // Now has users assigned
            }),
          ]);
        })
      );

      // Refresh to show updated user count
      const refreshButton2 = screen.getByTestId("refresh-roles");
      await user.click(refreshButton2);

      await waitFor(() => {
        expect(screen.getByText(/2 users/i)).toBeInTheDocument();
      });

      const deleteButton = screen.getByTestId("delete-role-project-manager");
      await user.click(deleteButton);

      await waitFor(() => {
        expect(screen.getByText(/Delete Role/i)).toBeInTheDocument();
      });

      const confirmDeleteButton = screen.getByRole("button", {
        name: /Delete/i,
      });
      await user.click(confirmDeleteButton);

      // Should show error about users assigned
      await waitFor(() => {
        expect(
          screen.getByText(/Cannot delete role.*2 users/i)
        ).toBeInTheDocument();
      });

      // Step 11: Test successful deletion after removing users
      server.use(
        http.delete("/api/roles/project-manager", () => {
          return HttpResponse.json({ success: true });
        }),

        http.get("/api/roles", () => {
          return HttpResponse.json([
            createMockRole({
              name: "admin",
              displayName: "Administrator",
              isCustom: false,
            }),
            createMockRole({
              name: "manager",
              displayName: "Manager",
              isCustom: false,
            }),
            createMockRole({
              name: "employee",
              displayName: "Employee",
              isCustom: false,
            }),
            createMockRole({
              name: "client",
              displayName: "Client",
              isCustom: false,
            }),
            createMockRole({
              name: "project-manager",
              displayName: "Project Manager",
              isCustom: true,
              userCount: 0, // No users assigned
            }),
          ]);
        })
      );

      // Simulate removing users from role (refresh the data)
      const refreshButton3 = screen.getByTestId("refresh-roles");
      await user.click(refreshButton3);

      await waitFor(() => {
        expect(screen.getByText(/0 users/i)).toBeInTheDocument();
      });

      // Now try deletion again
      const deleteButton2 = screen.getByTestId("delete-role-project-manager");
      await user.click(deleteButton2);

      const confirmDeleteButton2 = screen.getByRole("button", {
        name: /Delete/i,
      });
      await user.click(confirmDeleteButton2);

      // Should succeed this time
      await waitFor(() => {
        expect(
          screen.getByText(/Role deleted successfully/i)
        ).toBeInTheDocument();
      });

      // Update roles list to remove deleted role
      server.use(
        http.get("/api/roles", () => {
          return HttpResponse.json([
            createMockRole({
              name: "admin",
              displayName: "Administrator",
              isCustom: false,
            }),
            createMockRole({
              name: "manager",
              displayName: "Manager",
              isCustom: false,
            }),
            createMockRole({
              name: "employee",
              displayName: "Employee",
              isCustom: false,
            }),
            createMockRole({
              name: "client",
              displayName: "Client",
              isCustom: false,
            }),
          ]);
        })
      );

      // Verify role is removed from list
      await waitFor(() => {
        expect(screen.queryByText("Project Manager")).not.toBeInTheDocument();
      });
    });

    it("should handle role management workflow for manager users", async () => {
      const managerUser = createMockUser({
        role: "manager",
        name: "Manager User",
      });

      // Manager should have limited permissions
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "settings-manage-roles": false, // No role management access
              "team-view-team": true,
              "dashboard-view-team": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={managerUser}>
          <App />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Manager User")).toBeInTheDocument();
      });

      // Try to access role management - should be denied
      const settingsMenu = screen.queryByText(/Settings/i);

      if (settingsMenu) {
        await user.click(settingsMenu);

        // Should not see role management option
        expect(screen.queryByText(/Role Management/i)).not.toBeInTheDocument();
      } else {
        // Settings menu should not be visible at all
        expect(settingsMenu).not.toBeInTheDocument();
      }

      // Try direct navigation to role management
      window.history.pushState({}, "", "/admin/roles");

      await waitFor(() => {
        expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        expect(
          screen.getByText(/You don't have permission/i)
        ).toBeInTheDocument();
      });
    });

    it("should handle role management workflow errors gracefully", async () => {
      const adminUser = createMockUser({ role: "admin" });

      render(
        <TestWrapper user={adminUser}>
          <App />
        </TestWrapper>
      );

      // Navigate to role management
      await waitFor(() => {
        expect(screen.getByText(/Settings/i)).toBeInTheDocument();
      });

      await user.click(screen.getByText(/Settings/i));
      await user.click(screen.getByText(/Role Management/i));

      // Test API error handling during role creation
      server.use(
        http.post("/api/roles", () => {
          return new HttpResponse(null, { status: 500 });
        })
      );

      const createRoleButton = screen.getByText(/Create Role/i);
      await user.click(createRoleButton);

      // Fill form
      await user.type(screen.getByLabelText(/Role Name/i), "test-role");
      await user.type(screen.getByLabelText(/Display Name/i), "Test Role");

      // Submit and expect error
      await user.click(screen.getByRole("button", { name: /Create/i }));

      await waitFor(() => {
        expect(screen.getByText(/Failed to create role/i)).toBeInTheDocument();
      });

      // Test network timeout handling
      server.use(
        http.get("/api/roles", () => {
          return new Promise(() => {}); // Never resolves
        })
      );

      const refreshButton = screen.getByTestId("refresh-roles");
      await user.click(refreshButton);

      // Should show loading state
      expect(screen.getByTestId("roles-loading")).toBeInTheDocument();
    });
  });

  describe("Permission-Based UI Workflow", () => {
    it("should adapt UI based on user permissions throughout the workflow", async () => {
      const employeeUser = createMockUser({
        role: "employee",
        name: "Employee User",
      });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "dashboard-view-self": true,
              "tasks-view-self": true,
              "attendance-view": true,
              "leaves-view": true,
              "settings-manage-roles": false,
              "team-view-all": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={employeeUser}>
          <App />
        </TestWrapper>
      );

      // Step 1: Verify employee sees limited navigation
      await waitFor(() => {
        expect(screen.getByText("Employee User")).toBeInTheDocument();
        expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
        expect(screen.getByText(/Attendance/i)).toBeInTheDocument();
        expect(screen.getByText(/Leaves/i)).toBeInTheDocument();

        // Should not see admin features
        expect(screen.queryByText(/Settings/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Team/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Reports/i)).not.toBeInTheDocument();
      });

      // Step 2: Navigate to dashboard and verify self-only data
      await user.click(screen.getByText(/Dashboard/i));

      await waitFor(() => {
        expect(screen.getByText(/My Dashboard/i)).toBeInTheDocument();
        // Should not see team or organization-wide data
        expect(screen.queryByText(/Team Performance/i)).not.toBeInTheDocument();
        expect(
          screen.queryByText(/Organization Overview/i)
        ).not.toBeInTheDocument();
      });

      // Step 3: Navigate to tasks and verify limited actions
      await user.click(screen.getByText(/Tasks/i));

      await waitFor(() => {
        expect(screen.getByText(/My Tasks/i)).toBeInTheDocument();
        // Should not see create/edit/delete buttons
        expect(screen.queryByText(/Create Task/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Edit/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Delete/i)).not.toBeInTheDocument();
      });

      // Step 4: Try to access restricted areas directly
      window.history.pushState({}, "", "/admin/roles");

      await waitFor(() => {
        expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
      });

      // Step 5: Simulate permission upgrade (promotion to manager)
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "dashboard-view-team": true,
              "tasks-view-team": true,
              "team-view-team": true,
              "attendance-view": true,
              "leaves-view": true,
              "settings-manage-roles": false,
            }),
          });
        })
      );

      // Navigate back to dashboard to trigger permission refresh
      window.history.pushState({}, "", "/dashboard");

      await waitFor(() => {
        expect(screen.getByText(/Team Dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/Team/i)).toBeInTheDocument();
      });

      // Should now see team-related features
      await user.click(screen.getByText(/Team/i));

      await waitFor(() => {
        expect(screen.getByText(/Team Management/i)).toBeInTheDocument();
        expect(screen.getByText(/Team Members/i)).toBeInTheDocument();
      });
    });
  });

  describe("Client-Specific Workflow", () => {
    it("should handle client user workflow with project-based access", async () => {
      const clientUser = createMockUser({
        role: "client",
        name: "Client User",
        client: "client-123",
        clientProjects: [
          { projectId: "project-1", isActive: true, name: "Website Redesign" },
          { projectId: "project-2", isActive: false, name: "Mobile App" },
        ],
      });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "dashboard-view-self": true,
              "tasks-view-self": true,
              "calendar-view-self": true,
              "reports-view-self": true,
              "notifications-view-self": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={clientUser}>
          <App />
        </TestWrapper>
      );

      // Step 1: Verify client sees only allowed navigation
      await waitFor(() => {
        expect(screen.getByText("Client User")).toBeInTheDocument();
        expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
        expect(screen.getByText(/Calendar/i)).toBeInTheDocument();
        expect(screen.getByText(/Reports/i)).toBeInTheDocument();
        expect(screen.getByText(/Notifications/i)).toBeInTheDocument();

        // Should not see internal features
        expect(screen.queryByText(/Team/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Attendance/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Leaves/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Payroll/i)).not.toBeInTheDocument();
      });

      // Step 2: Navigate to tasks and verify project-specific data
      await user.click(screen.getByText(/Tasks/i));

      await waitFor(() => {
        expect(screen.getByText(/Project Tasks/i)).toBeInTheDocument();
        expect(screen.getByText(/Website Redesign/i)).toBeInTheDocument();
        // Should not see inactive project
        expect(screen.queryByText(/Mobile App/i)).not.toBeInTheDocument();
      });

      // Step 3: Navigate to reports and verify project-specific reports
      await user.click(screen.getByText(/Reports/i));

      await waitFor(() => {
        expect(screen.getByText(/Project Reports/i)).toBeInTheDocument();
        expect(screen.getByText(/Progress Overview/i)).toBeInTheDocument();
      });

      // Step 4: Verify access restrictions
      window.history.pushState({}, "", "/admin/team");

      await waitFor(() => {
        expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
      });
    });
  });
});
