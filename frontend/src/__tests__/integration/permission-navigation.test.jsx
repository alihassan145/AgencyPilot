import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import TopNav from "../../components/TopNav";
import ProtectedRoute from "../../components/ProtectedRoute";
import ConditionalRender from "../../components/ConditionalRender";
import AccessDenied from "../../components/AccessDenied";
import { AuthContext } from "../../context/AuthContext";
import { server } from "../setup";
import { http, HttpResponse } from "msw";

// Mock store
const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: (state = { user: null, isAuthenticated: false }, action) => state,
      ...initialState,
    },
  });
};

// Mock components for testing
const TestComponent = () => <div>Protected Content</div>;
const PublicComponent = () => <div>Public Content</div>;

// Test wrapper with all providers
const TestWrapper = ({ children, user = null, store = null }) => {
  const mockStore = store || createMockStore();

  return (
    <Provider store={mockStore}>
      <BrowserRouter>
        <AuthContext.Provider value={{ user, isAuthenticated: !!user }}>
          {children}
        </AuthContext.Provider>
      </BrowserRouter>
    </Provider>
  );
};

describe("Permission-Based Navigation Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("TopNav Component", () => {
    it("should render admin navigation for admin users", async () => {
      const adminUser = createMockUser({ role: "admin" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "settings-manage-roles": true,
              "team-view-all": true,
              "reports-view-all": true,
              "clients-view-all": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={adminUser}>
          <TopNav />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/Team/i)).toBeInTheDocument();
        expect(screen.getByText(/Clients/i)).toBeInTheDocument();
        expect(screen.getByText(/Reports/i)).toBeInTheDocument();
        expect(screen.getByText(/Settings/i)).toBeInTheDocument();
      });
    });

    it("should render limited navigation for employee users", async () => {
      const employeeUser = createMockUser({ role: "employee" });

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
          <TopNav />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
        expect(screen.getByText(/Attendance/i)).toBeInTheDocument();
        expect(screen.getByText(/Leaves/i)).toBeInTheDocument();
        expect(screen.queryByText(/Settings/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Team/i)).not.toBeInTheDocument();
      });
    });

    it("should render client-specific navigation for client users", async () => {
      const clientUser = createMockUser({ role: "client" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "dashboard-view-self": true,
              "tasks-view-self": true,
              "calendar-view-self": true,
              "reports-view-self": true,
              "notifications-view-self": true,
              "team-view-all": false,
              "settings-manage-roles": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={clientUser}>
          <TopNav />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
        expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
        expect(screen.getByText(/Calendar/i)).toBeInTheDocument();
        expect(screen.getByText(/Reports/i)).toBeInTheDocument();
        expect(screen.getByText(/Notifications/i)).toBeInTheDocument();

        // Should not see admin/employee specific items
        expect(screen.queryByText(/Team/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Attendance/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Leaves/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/Payroll/i)).not.toBeInTheDocument();
      });
    });

    it("should update navigation when user permissions change", async () => {
      const user = createMockUser({ role: "employee" });

      // Initial permissions
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "dashboard-view-self": true,
              "tasks-view-self": true,
              "team-view-all": false,
            }),
          });
        })
      );

      const { rerender } = render(
        <TestWrapper user={user}>
          <TopNav />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText(/Team/i)).not.toBeInTheDocument();
      });

      // Update permissions to include team access
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "dashboard-view-self": true,
              "tasks-view-self": true,
              "team-view-all": true,
            }),
          });
        })
      );

      // Update user role to manager
      const updatedUser = { ...user, role: "manager" };
      rerender(
        <TestWrapper user={updatedUser}>
          <TopNav />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/Team/i)).toBeInTheDocument();
      });
    });

    it("should show role indicator in navigation", async () => {
      const managerUser = createMockUser({
        role: "manager",
        name: "John Manager",
      });

      render(
        <TestWrapper user={managerUser}>
          <TopNav />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText(/John Manager/i)).toBeInTheDocument();
        expect(screen.getByText(/Manager/i)).toBeInTheDocument();
      });
    });

    it("should handle navigation loading states", async () => {
      const user = createMockUser({ role: "employee" });

      // Delay the permissions response
      server.use(
        http.get("/api/permissions/my", () => {
          return new Promise((resolve) => {
            setTimeout(() => {
              resolve(
                HttpResponse.json({
                  permissions: createMockPermissions(),
                })
              );
            }, 100);
          });
        })
      );

      render(
        <TestWrapper user={user}>
          <TopNav />
        </TestWrapper>
      );

      // Should show loading state initially
      expect(screen.getByTestId("nav-loading")).toBeInTheDocument();

      // Should show navigation after loading
      await waitFor(() => {
        expect(screen.queryByTestId("nav-loading")).not.toBeInTheDocument();
        expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
      });
    });
  });

  describe("ProtectedRoute Component", () => {
    it("should render content for users with required permission", async () => {
      const adminUser = createMockUser({ role: "admin" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "settings-manage-roles": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={adminUser}>
          <ProtectedRoute requiredPermission="settings-manage-roles">
            <TestComponent />
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Protected Content")).toBeInTheDocument();
      });
    });

    it("should show access denied for users without required permission", async () => {
      const employeeUser = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "settings-manage-roles": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={employeeUser}>
          <ProtectedRoute requiredPermission="settings-manage-roles">
            <TestComponent />
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
        expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
      });
    });

    it("should render custom fallback component", async () => {
      const employeeUser = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "admin-access": false,
            }),
          });
        })
      );

      const CustomFallback = () => <div>Custom Access Denied</div>;

      render(
        <TestWrapper user={employeeUser}>
          <ProtectedRoute
            requiredPermission="admin-access"
            fallback={<CustomFallback />}
          >
            <TestComponent />
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Custom Access Denied")).toBeInTheDocument();
        expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
      });
    });

    it("should handle multiple required permissions", async () => {
      const managerUser = createMockUser({ role: "manager" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "team-view-all": true,
              "reports-view-all": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={managerUser}>
          <ProtectedRoute
            requiredPermissions={["team-view-all", "reports-view-all"]}
          >
            <TestComponent />
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
        expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
      });
    });

    it("should handle any of multiple permissions", async () => {
      const managerUser = createMockUser({ role: "manager" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "team-view-all": true,
              "reports-view-all": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={managerUser}>
          <ProtectedRoute
            requiredPermissions={["team-view-all", "reports-view-all"]}
            requireAll={false}
          >
            <TestComponent />
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Protected Content")).toBeInTheDocument();
      });
    });
  });

  describe("ConditionalRender Component", () => {
    it("should render content when permission is granted", async () => {
      const adminUser = createMockUser({ role: "admin" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "users-delete": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={adminUser}>
          <ConditionalRender permission="users-delete">
            <button>Delete User</button>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Delete User")).toBeInTheDocument();
      });
    });

    it("should not render content when permission is denied", async () => {
      const employeeUser = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "users-delete": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={employeeUser}>
          <ConditionalRender permission="users-delete">
            <button>Delete User</button>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText("Delete User")).not.toBeInTheDocument();
      });
    });

    it("should render fallback content when permission is denied", async () => {
      const employeeUser = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "users-edit": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={employeeUser}>
          <ConditionalRender
            permission="users-edit"
            fallback={<span>View Only</span>}
          >
            <button>Edit User</button>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText("Edit User")).not.toBeInTheDocument();
        expect(screen.getByText("View Only")).toBeInTheDocument();
      });
    });

    it("should handle role-based rendering", async () => {
      const managerUser = createMockUser({ role: "manager" });

      render(
        <TestWrapper user={managerUser}>
          <ConditionalRender role="manager">
            <div>Manager Only Content</div>
          </ConditionalRender>
          <ConditionalRender role="admin">
            <div>Admin Only Content</div>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Manager Only Content")).toBeInTheDocument();
        expect(
          screen.queryByText("Admin Only Content")
        ).not.toBeInTheDocument();
      });
    });

    it("should handle multiple roles", async () => {
      const managerUser = createMockUser({ role: "manager" });

      render(
        <TestWrapper user={managerUser}>
          <ConditionalRender roles={["admin", "manager"]}>
            <div>Admin or Manager Content</div>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(
          screen.getByText("Admin or Manager Content")
        ).toBeInTheDocument();
      });
    });
  });

  describe("AccessDenied Component", () => {
    it("should render access denied message", () => {
      render(
        <TestWrapper>
          <AccessDenied />
        </TestWrapper>
      );

      expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
      expect(
        screen.getByText(/You don't have permission/i)
      ).toBeInTheDocument();
    });

    it("should render custom message", () => {
      render(
        <TestWrapper>
          <AccessDenied message="Custom access denied message" />
        </TestWrapper>
      );

      expect(
        screen.getByText("Custom access denied message")
      ).toBeInTheDocument();
    });

    it("should show suggested actions", () => {
      render(
        <TestWrapper>
          <AccessDenied
            message="You need admin access"
            suggestions={[
              "Contact your administrator",
              "Request elevated permissions",
            ]}
          />
        </TestWrapper>
      );

      expect(
        screen.getByText("Contact your administrator")
      ).toBeInTheDocument();
      expect(
        screen.getByText("Request elevated permissions")
      ).toBeInTheDocument();
    });

    it("should provide navigation back to dashboard", () => {
      render(
        <TestWrapper>
          <AccessDenied showBackButton={true} />
        </TestWrapper>
      );

      const backButton = screen.getByText(/Back to Dashboard/i);
      expect(backButton).toBeInTheDocument();
      expect(backButton.closest("a")).toHaveAttribute("href", "/dashboard");
    });
  });

  describe("Complex Permission Scenarios", () => {
    it("should handle nested permission checks", async () => {
      const managerUser = createMockUser({ role: "manager" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "team-view-team": true,
              "team-edit": false,
              "team-delete": false,
            }),
          });
        })
      );

      render(
        <TestWrapper user={managerUser}>
          <ProtectedRoute requiredPermission="team-view-team">
            <div>Team List</div>
            <ConditionalRender permission="team-edit">
              <button>Edit Team</button>
            </ConditionalRender>
            <ConditionalRender permission="team-delete">
              <button>Delete Team</button>
            </ConditionalRender>
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Team List")).toBeInTheDocument();
        expect(screen.queryByText("Edit Team")).not.toBeInTheDocument();
        expect(screen.queryByText("Delete Team")).not.toBeInTheDocument();
      });
    });

    it("should handle permission changes in real-time", async () => {
      const user = createMockUser({ role: "employee" });

      // Initial permissions
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "tasks-edit": false,
            }),
          });
        })
      );

      const { rerender } = render(
        <TestWrapper user={user}>
          <ConditionalRender permission="tasks-edit">
            <button>Edit Task</button>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText("Edit Task")).not.toBeInTheDocument();
      });

      // Update permissions
      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "tasks-edit": true,
            }),
          });
        })
      );

      // Trigger re-render (simulating permission update)
      rerender(
        <TestWrapper user={user}>
          <ConditionalRender permission="tasks-edit">
            <button>Edit Task</button>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("Edit Task")).toBeInTheDocument();
      });
    });

    it("should handle scope-based permissions", async () => {
      const managerUser = createMockUser({ role: "manager" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "reports-view-all": false,
              "reports-view-team": true,
              "reports-view-self": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={managerUser}>
          <ConditionalRender permission="reports-view-all">
            <div>All Reports</div>
          </ConditionalRender>
          <ConditionalRender permission="reports-view-team">
            <div>Team Reports</div>
          </ConditionalRender>
          <ConditionalRender permission="reports-view-self">
            <div>My Reports</div>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.queryByText("All Reports")).not.toBeInTheDocument();
        expect(screen.getByText("Team Reports")).toBeInTheDocument();
        expect(screen.getByText("My Reports")).toBeInTheDocument();
      });
    });

    it("should handle client-specific permissions", async () => {
      const clientUser = createMockUser({
        role: "client",
        client: "client-123",
        clientProjects: [
          { projectId: "project-1", isActive: true },
          { projectId: "project-2", isActive: false },
        ],
      });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({
            permissions: createMockPermissions({
              "tasks-view-self": true,
              "calendar-view-self": true,
              "reports-view-self": true,
            }),
          });
        })
      );

      render(
        <TestWrapper user={clientUser}>
          <ConditionalRender permission="tasks-view-self">
            <div>My Project Tasks</div>
          </ConditionalRender>
          <ConditionalRender permission="calendar-view-self">
            <div>Project Calendar</div>
          </ConditionalRender>
          <ConditionalRender permission="team-view-all">
            <div>Team Management</div>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText("My Project Tasks")).toBeInTheDocument();
        expect(screen.getByText("Project Calendar")).toBeInTheDocument();
        expect(screen.queryByText("Team Management")).not.toBeInTheDocument();
      });
    });
  });

  describe("Error Handling", () => {
    it("should handle permission loading errors gracefully", async () => {
      const user = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return new HttpResponse(null, { status: 500 });
        })
      );

      render(
        <TestWrapper user={user}>
          <ProtectedRoute requiredPermission="tasks-view-self">
            <TestComponent />
          </ProtectedRoute>
        </TestWrapper>
      );

      await waitFor(() => {
        // Should show access denied when permissions fail to load
        expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
      });
    });

    it("should handle network timeouts", async () => {
      const user = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return new Promise(() => {}); // Never resolves
        })
      );

      render(
        <TestWrapper user={user}>
          <ConditionalRender permission="tasks-view-self">
            <div>Task Content</div>
          </ConditionalRender>
        </TestWrapper>
      );

      // Should show loading state
      expect(screen.getByTestId("permission-loading")).toBeInTheDocument();
      expect(screen.queryByText("Task Content")).not.toBeInTheDocument();
    });

    it("should handle malformed permission responses", async () => {
      const user = createMockUser({ role: "employee" });

      server.use(
        http.get("/api/permissions/my", () => {
          return HttpResponse.json({ invalid: "response" });
        })
      );

      render(
        <TestWrapper user={user}>
          <ConditionalRender permission="tasks-view-self">
            <div>Task Content</div>
          </ConditionalRender>
        </TestWrapper>
      );

      await waitFor(() => {
        // Should deny access when response is malformed
        expect(screen.queryByText("Task Content")).not.toBeInTheDocument();
      });
    });
  });
});
