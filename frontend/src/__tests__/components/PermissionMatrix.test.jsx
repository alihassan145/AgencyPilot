import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import PermissionMatrix from "../../components/PermissionMatrix";
import { server } from "../setup";
import { http, HttpResponse } from "msw";

// Mock the useRolePermissions hook
const mockUseRolePermissions = vi.fn();
vi.mock("../../hooks/useRoles", () => ({
  useRolePermissions: mockUseRolePermissions,
}));

describe("PermissionMatrix Component", () => {
  const mockPermissions = {
    "dashboard-view-all": true,
    "dashboard-view-team": false,
    "dashboard-view-self": true,
    "tasks-view-all": false,
    "tasks-view-team": true,
    "tasks-view-self": true,
    "tasks-add": true,
    "tasks-edit": false,
    "tasks-delete": false,
    "team-view-all": true,
    "team-add": false,
    "team-edit": false,
    "team-delete": false,
  };

  const mockPermissionGroups = {
    dashboard: [
      {
        key: "dashboard-view-all",
        label: "View All Dashboard Data",
        scope: "all",
      },
      {
        key: "dashboard-view-team",
        label: "View Team Dashboard Data",
        scope: "team",
      },
      {
        key: "dashboard-view-self",
        label: "View Own Dashboard Data",
        scope: "self",
      },
    ],
    tasks: [
      { key: "tasks-view-all", label: "View All Tasks", scope: "all" },
      { key: "tasks-view-team", label: "View Team Tasks", scope: "team" },
      { key: "tasks-view-self", label: "View Own Tasks", scope: "self" },
      { key: "tasks-add", label: "Create Tasks", scope: "action" },
      { key: "tasks-edit", label: "Edit Tasks", scope: "action" },
      { key: "tasks-delete", label: "Delete Tasks", scope: "action" },
    ],
    team: [
      { key: "team-view-all", label: "View All Team Members", scope: "all" },
      { key: "team-add", label: "Add Team Members", scope: "action" },
      { key: "team-edit", label: "Edit Team Members", scope: "action" },
      { key: "team-delete", label: "Delete Team Members", scope: "action" },
    ],
  };

  const defaultHookReturn = {
    permissions: mockPermissions,
    loading: false,
    error: null,
    updatePermissions: vi.fn().mockResolvedValue({ success: true }),
    getPermissionGroups: vi.fn().mockReturnValue(mockPermissionGroups),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseRolePermissions.mockReturnValue(defaultHookReturn);
  });

  describe("Rendering", () => {
    it("should render permission matrix with role permissions", () => {
      render(<PermissionMatrix roleName="manager" />);

      expect(screen.getByText(/Permission Matrix/i)).toBeInTheDocument();
      expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
      expect(screen.getByText(/Team/i)).toBeInTheDocument();
    });

    it("should show loading state", () => {
      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        loading: true,
        permissions: null,
      });

      render(<PermissionMatrix roleName="manager" />);

      expect(screen.getByText(/Loading permissions/i)).toBeInTheDocument();
    });

    it("should show error state", () => {
      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        loading: false,
        error: "Failed to load permissions",
        permissions: null,
      });

      render(<PermissionMatrix roleName="manager" />);

      expect(
        screen.getByText(/Failed to load permissions/i)
      ).toBeInTheDocument();
    });

    it("should display permission statistics", () => {
      render(<PermissionMatrix roleName="manager" />);

      // Should show stats based on mockPermissions
      const totalPerms = Object.keys(mockPermissions).length;
      const grantedPerms = Object.values(mockPermissions).filter(
        (p) => p === true
      ).length;
      const percentage = Math.round((grantedPerms / totalPerms) * 100);

      expect(
        screen.getByText(new RegExp(`${grantedPerms}.*granted`, "i"))
      ).toBeInTheDocument();
      expect(
        screen.getByText(new RegExp(`${percentage}%`, "i"))
      ).toBeInTheDocument();
    });

    it("should render permissions with correct visual indicators", () => {
      render(<PermissionMatrix roleName="manager" />);

      // Check for granted permissions (should have check icons or green indicators)
      const grantedPermissions = Object.entries(mockPermissions)
        .filter(([_, granted]) => granted)
        .map(([key, _]) => key);

      grantedPermissions.forEach((permission) => {
        const permissionElement = screen.getByTestId(
          `permission-${permission}`
        );
        expect(permissionElement).toHaveClass(/granted|enabled|true/);
      });
    });

    it("should show different icons for different permission scopes", () => {
      render(<PermissionMatrix roleName="manager" />);

      // Should have different visual indicators for all/team/self scopes
      expect(
        screen.getByTestId("permission-dashboard-view-all")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("permission-dashboard-view-team")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("permission-dashboard-view-self")
      ).toBeInTheDocument();
    });
  });

  describe("Permission Toggling", () => {
    it("should toggle permissions when editable", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const permissionToggle = screen.getByTestId("permission-tasks-edit");

      // Initially false
      expect(permissionToggle).toHaveClass(/denied|disabled|false/);

      fireEvent.click(permissionToggle);

      // Should be toggled to true
      expect(permissionToggle).toHaveClass(/granted|enabled|true/);
    });

    it("should not toggle permissions when not editable", () => {
      render(<PermissionMatrix roleName="manager" canEdit={false} />);

      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      const initialClass = permissionToggle.className;

      fireEvent.click(permissionToggle);

      // Should remain unchanged
      expect(permissionToggle.className).toBe(initialClass);
    });

    it("should show save and reset buttons when there are changes", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Initially no save/reset buttons
      expect(screen.queryByText(/Save Changes/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Reset/i)).not.toBeInTheDocument();

      // Make a change
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      // Should show save/reset buttons
      await waitFor(() => {
        expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
        expect(screen.getByText(/Reset/i)).toBeInTheDocument();
      });
    });

    it("should reset changes when reset button is clicked", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Make a change
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      await waitFor(() => {
        expect(screen.getByText(/Reset/i)).toBeInTheDocument();
      });

      // Click reset
      fireEvent.click(screen.getByText(/Reset/i));

      // Should revert to original state
      expect(permissionToggle).toHaveClass(/denied|disabled|false/);
      expect(screen.queryByText(/Save Changes/i)).not.toBeInTheDocument();
    });
  });

  describe("Bulk Operations", () => {
    it("should enable all permissions for a module", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Find and click "Enable All" for tasks module
      const enableAllButton = screen.getByTestId("enable-all-tasks");
      fireEvent.click(enableAllButton);

      // All task permissions should be enabled
      await waitFor(() => {
        expect(screen.getByTestId("permission-tasks-view-all")).toHaveClass(
          /granted|enabled|true/
        );
        expect(screen.getByTestId("permission-tasks-edit")).toHaveClass(
          /granted|enabled|true/
        );
        expect(screen.getByTestId("permission-tasks-delete")).toHaveClass(
          /granted|enabled|true/
        );
      });

      // Should show save button
      expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
    });

    it("should disable all permissions for a module", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Find and click "Disable All" for tasks module
      const disableAllButton = screen.getByTestId("disable-all-tasks");
      fireEvent.click(disableAllButton);

      // All task permissions should be disabled
      await waitFor(() => {
        expect(screen.getByTestId("permission-tasks-view-team")).toHaveClass(
          /denied|disabled|false/
        );
        expect(screen.getByTestId("permission-tasks-view-self")).toHaveClass(
          /denied|disabled|false/
        );
        expect(screen.getByTestId("permission-tasks-add")).toHaveClass(
          /denied|disabled|false/
        );
      });
    });

    it("should enable all permissions of a specific access level", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Find and click "Enable All Self" permissions
      const enableSelfButton = screen.getByTestId("enable-all-self");
      fireEvent.click(enableSelfButton);

      // All "self" permissions should be enabled
      await waitFor(() => {
        expect(
          screen.getByTestId("permission-dashboard-view-self")
        ).toHaveClass(/granted|enabled|true/);
        expect(screen.getByTestId("permission-tasks-view-self")).toHaveClass(
          /granted|enabled|true/
        );
      });
    });
  });

  describe("Saving Changes", () => {
    it("should save changes successfully", async () => {
      const onMessage = vi.fn();
      const onUpdate = vi.fn();

      render(
        <PermissionMatrix
          roleName="manager"
          canEdit={true}
          onMessage={onMessage}
          onUpdate={onUpdate}
        />
      );

      // Make a change
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      await waitFor(() => {
        expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
      });

      // Click save
      fireEvent.click(screen.getByText(/Save Changes/i));

      await waitFor(() => {
        expect(defaultHookReturn.updatePermissions).toHaveBeenCalledWith(
          expect.objectContaining({
            "tasks-edit": true,
          })
        );
      });

      // Should call success callback
      expect(onMessage).toHaveBeenCalledWith({
        type: "success",
        text: "Permissions updated successfully",
      });

      expect(onUpdate).toHaveBeenCalledWith("manager", {
        permissions: expect.any(Object),
      });
    });

    it("should handle save errors", async () => {
      const onMessage = vi.fn();
      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        updatePermissions: vi.fn().mockResolvedValue({
          success: false,
          error: "Permission update failed",
        }),
      });

      render(
        <PermissionMatrix
          roleName="manager"
          canEdit={true}
          onMessage={onMessage}
        />
      );

      // Make a change and save
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      await waitFor(() => {
        expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText(/Save Changes/i));

      await waitFor(() => {
        expect(onMessage).toHaveBeenCalledWith({
          type: "error",
          text: "Permission update failed",
        });
      });
    });

    it("should handle network errors during save", async () => {
      const onMessage = vi.fn();
      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        updatePermissions: vi
          .fn()
          .mockRejectedValue(new Error("Network error")),
      });

      render(
        <PermissionMatrix
          roleName="manager"
          canEdit={true}
          onMessage={onMessage}
        />
      );

      // Make a change and save
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      await waitFor(() => {
        expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText(/Save Changes/i));

      await waitFor(() => {
        expect(onMessage).toHaveBeenCalledWith({
          type: "error",
          text: "Failed to save permissions",
        });
      });
    });

    it("should show loading state while saving", async () => {
      let resolveUpdate;
      const updatePromise = new Promise((resolve) => {
        resolveUpdate = resolve;
      });

      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        updatePermissions: vi.fn().mockReturnValue(updatePromise),
      });

      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Make a change and save
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      await waitFor(() => {
        expect(screen.getByText(/Save Changes/i)).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText(/Save Changes/i));

      // Should show saving state
      expect(screen.getByText(/Saving/i)).toBeInTheDocument();
      expect(screen.getByText(/Save Changes/i)).toBeDisabled();

      // Resolve the promise
      resolveUpdate({ success: true });

      await waitFor(() => {
        expect(screen.queryByText(/Saving/i)).not.toBeInTheDocument();
      });
    });
  });

  describe("Permission Grouping and Organization", () => {
    it("should group permissions by module", () => {
      render(<PermissionMatrix roleName="manager" />);

      // Should have module sections
      expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/Tasks/i)).toBeInTheDocument();
      expect(screen.getByText(/Team/i)).toBeInTheDocument();

      // Each module should contain its permissions
      const dashboardSection = screen.getByTestId("module-dashboard");
      expect(dashboardSection).toContainElement(
        screen.getByTestId("permission-dashboard-view-all")
      );
      expect(dashboardSection).toContainElement(
        screen.getByTestId("permission-dashboard-view-team")
      );
      expect(dashboardSection).toContainElement(
        screen.getByTestId("permission-dashboard-view-self")
      );
    });

    it("should show permission counts per module", () => {
      render(<PermissionMatrix roleName="manager" />);

      // Should show how many permissions are granted vs total for each module
      const dashboardModule = screen.getByTestId("module-dashboard");
      expect(dashboardModule).toHaveTextContent(/2.*3/); // 2 granted out of 3 total

      const tasksModule = screen.getByTestId("module-tasks");
      expect(tasksModule).toHaveTextContent(/3.*6/); // 3 granted out of 6 total
    });

    it("should handle empty permission groups", () => {
      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        getPermissionGroups: vi.fn().mockReturnValue({}),
      });

      render(<PermissionMatrix roleName="manager" />);

      expect(screen.getByText(/No permissions available/i)).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("should have proper ARIA labels", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Permission toggles should have proper labels
      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      expect(permissionToggle).toHaveAttribute(
        "aria-label",
        expect.stringContaining("Edit Tasks")
      );
      expect(permissionToggle).toHaveAttribute("role", "switch");
    });

    it("should support keyboard navigation", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const permissionToggle = screen.getByTestId("permission-tasks-edit");

      // Should be focusable
      permissionToggle.focus();
      expect(document.activeElement).toBe(permissionToggle);

      // Should toggle on Enter key
      fireEvent.keyDown(permissionToggle, { key: "Enter" });
      expect(permissionToggle).toHaveClass(/granted|enabled|true/);

      // Should toggle on Space key
      fireEvent.keyDown(permissionToggle, { key: " " });
      expect(permissionToggle).toHaveClass(/denied|disabled|false/);
    });

    it("should announce changes to screen readers", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      // Should have aria-live region for announcements
      await waitFor(() => {
        const announcement = screen.getByRole("status");
        expect(announcement).toHaveTextContent(/Edit Tasks.*enabled/i);
      });
    });
  });

  describe("Visual Indicators", () => {
    it("should use different colors for different permission states", () => {
      render(<PermissionMatrix roleName="manager" />);

      // Granted permissions should have success/green styling
      const grantedPermission = screen.getByTestId(
        "permission-dashboard-view-all"
      );
      expect(grantedPermission).toHaveClass(/text-green|bg-green|border-green/);

      // Denied permissions should have error/red styling
      const deniedPermission = screen.getByTestId("permission-tasks-edit");
      expect(deniedPermission).toHaveClass(/text-red|bg-red|border-red/);
    });

    it("should show different icons for different permission scopes", () => {
      render(<PermissionMatrix roleName="manager" />);

      // All scope should have globe icon
      const allPermission = screen.getByTestId("permission-dashboard-view-all");
      expect(allPermission).toContainElement(screen.getByTestId("icon-globe"));

      // Team scope should have users icon
      const teamPermission = screen.getByTestId("permission-tasks-view-team");
      expect(teamPermission).toContainElement(screen.getByTestId("icon-users"));

      // Self scope should have user icon
      const selfPermission = screen.getByTestId(
        "permission-dashboard-view-self"
      );
      expect(selfPermission).toContainElement(screen.getByTestId("icon-user"));
    });

    it("should highlight changed permissions", async () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const permissionToggle = screen.getByTestId("permission-tasks-edit");
      fireEvent.click(permissionToggle);

      // Changed permission should have highlight styling
      await waitFor(() => {
        expect(permissionToggle).toHaveClass(/changed|modified|highlight/);
      });
    });
  });

  describe("Performance", () => {
    it("should not re-render unnecessarily", () => {
      const { rerender } = render(<PermissionMatrix roleName="manager" />);

      // Re-render with same props
      rerender(<PermissionMatrix roleName="manager" />);

      // Should not cause additional API calls
      expect(mockUseRolePermissions).toHaveBeenCalledTimes(2); // Initial + rerender
    });

    it("should handle large permission sets efficiently", () => {
      const largePermissionSet = {};
      for (let i = 0; i < 100; i++) {
        largePermissionSet[`permission-${i}`] = i % 2 === 0;
      }

      mockUseRolePermissions.mockReturnValue({
        ...defaultHookReturn,
        permissions: largePermissionSet,
      });

      const startTime = performance.now();
      render(<PermissionMatrix roleName="manager" />);
      const endTime = performance.now();

      // Should render within reasonable time (less than 100ms)
      expect(endTime - startTime).toBeLessThan(100);
    });
  });
});
