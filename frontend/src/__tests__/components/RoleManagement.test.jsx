import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import RoleManagement from "../../pages/admin/RoleManagement";
import { server } from "../setup";
import { http, HttpResponse } from "msw";

// Mock hooks
const mockUsePermissions = vi.fn();
const mockUseRoles = vi.fn();

vi.mock("../../hooks/usePermissions", () => ({
  usePermissions: mockUsePermissions,
}));

vi.mock("../../hooks/useRoles", () => ({
  useRoles: mockUseRoles,
}));

describe("RoleManagement Component", () => {
  const mockRoles = [
    {
      name: "admin",
      displayName: "Administrator",
      description: "Full system access",
      color: "red",
      isCustom: false,
      isActive: true,
      permissionCount: 50,
      totalPermissions: 50,
      userCount: 1,
    },
    {
      name: "manager",
      displayName: "Manager",
      description: "Team management access",
      color: "blue",
      isCustom: false,
      isActive: true,
      permissionCount: 30,
      totalPermissions: 50,
      userCount: 3,
    },
    {
      name: "custom-role",
      displayName: "Custom Role",
      description: "Custom role for testing",
      color: "green",
      isCustom: true,
      isActive: true,
      permissionCount: 15,
      totalPermissions: 50,
      userCount: 2,
    },
  ];

  const defaultPermissionsReturn = {
    hasPerm: vi.fn().mockReturnValue(true),
    isAdmin: vi.fn().mockReturnValue(true),
    loading: false,
  };

  const defaultRolesReturn = {
    roles: mockRoles,
    loading: false,
    error: null,
    createRole: vi.fn().mockResolvedValue({ success: true }),
    updateRole: vi.fn().mockResolvedValue({ success: true }),
    deleteRole: vi.fn().mockResolvedValue({ success: true }),
    resetRole: vi.fn().mockResolvedValue({ success: true }),
    refreshRoles: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUsePermissions.mockReturnValue(defaultPermissionsReturn);
    mockUseRoles.mockReturnValue(defaultRolesReturn);
  });

  describe("Rendering", () => {
    it("should render role management page", () => {
      render(<RoleManagement />);

      expect(screen.getByText(/Role Management/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Manage user roles and permissions/i)
      ).toBeInTheDocument();
    });

    it("should display all roles in a table", () => {
      render(<RoleManagement />);

      // Should show role table headers
      expect(screen.getByText(/Role Name/i)).toBeInTheDocument();
      expect(screen.getByText(/Description/i)).toBeInTheDocument();
      expect(screen.getByText(/Permissions/i)).toBeInTheDocument();
      expect(screen.getByText(/Users/i)).toBeInTheDocument();
      expect(screen.getByText(/Actions/i)).toBeInTheDocument();

      // Should show all roles
      expect(screen.getByText("Administrator")).toBeInTheDocument();
      expect(screen.getByText("Manager")).toBeInTheDocument();
      expect(screen.getByText("Custom Role")).toBeInTheDocument();
    });

    it("should show loading state", () => {
      mockUseRoles.mockReturnValue({
        ...defaultRolesReturn,
        loading: true,
        roles: [],
      });

      render(<RoleManagement />);

      expect(screen.getByText(/Loading roles/i)).toBeInTheDocument();
    });

    it("should show error state", () => {
      mockUseRoles.mockReturnValue({
        ...defaultRolesReturn,
        loading: false,
        error: "Failed to load roles",
        roles: [],
      });

      render(<RoleManagement />);

      expect(screen.getByText(/Failed to load roles/i)).toBeInTheDocument();
    });

    it("should show access denied for non-admin users", () => {
      mockUsePermissions.mockReturnValue({
        ...defaultPermissionsReturn,
        hasPerm: vi.fn().mockReturnValue(false),
        isAdmin: vi.fn().mockReturnValue(false),
      });

      render(<RoleManagement />);

      expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
      expect(
        screen.getByText(/You don't have permission/i)
      ).toBeInTheDocument();
    });

    it("should display role statistics", () => {
      render(<RoleManagement />);

      // Should show permission counts and percentages
      mockRoles.forEach((role) => {
        const percentage = Math.round(
          (role.permissionCount / role.totalPermissions) * 100
        );
        expect(
          screen.getByText(`${role.permissionCount}/${role.totalPermissions}`)
        ).toBeInTheDocument();
        expect(screen.getByText(`${percentage}%`)).toBeInTheDocument();
      });
    });

    it("should distinguish between system and custom roles", () => {
      render(<RoleManagement />);

      // System roles should have system badge
      const adminRow = screen.getByTestId("role-row-admin");
      expect(adminRow).toContainElement(screen.getByText(/System/i));

      // Custom roles should have custom badge
      const customRow = screen.getByTestId("role-row-custom-role");
      expect(customRow).toContainElement(screen.getByText(/Custom/i));
    });
  });

  describe("Role Creation", () => {
    it("should open create role modal", () => {
      render(<RoleManagement />);

      const createButton = screen.getByText(/Create Role/i);
      fireEvent.click(createButton);

      expect(screen.getByText(/Create New Role/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Role Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Display Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Description/i)).toBeInTheDocument();
    });

    it("should create a new role successfully", async () => {
      render(<RoleManagement />);

      // Open create modal
      fireEvent.click(screen.getByText(/Create Role/i));

      // Fill form
      fireEvent.change(screen.getByLabelText(/Role Name/i), {
        target: { value: "new-role" },
      });
      fireEvent.change(screen.getByLabelText(/Display Name/i), {
        target: { value: "New Role" },
      });
      fireEvent.change(screen.getByLabelText(/Description/i), {
        target: { value: "A new test role" },
      });

      // Submit form
      fireEvent.click(screen.getByText(/Create/i));

      await waitFor(() => {
        expect(defaultRolesReturn.createRole).toHaveBeenCalledWith({
          name: "new-role",
          displayName: "New Role",
          description: "A new test role",
          color: expect.any(String),
          permissions: expect.any(Object),
        });
      });

      // Should close modal and refresh roles
      expect(screen.queryByText(/Create New Role/i)).not.toBeInTheDocument();
      expect(defaultRolesReturn.refreshRoles).toHaveBeenCalled();
    });

    it("should validate role creation form", async () => {
      render(<RoleManagement />);

      // Open create modal
      fireEvent.click(screen.getByText(/Create Role/i));

      // Try to submit without required fields
      fireEvent.click(screen.getByText(/Create/i));

      await waitFor(() => {
        expect(screen.getByText(/Role name is required/i)).toBeInTheDocument();
        expect(
          screen.getByText(/Display name is required/i)
        ).toBeInTheDocument();
      });

      expect(defaultRolesReturn.createRole).not.toHaveBeenCalled();
    });

    it("should handle role creation errors", async () => {
      mockUseRoles.mockReturnValue({
        ...defaultRolesReturn,
        createRole: vi.fn().mockResolvedValue({
          success: false,
          error: "Role already exists",
        }),
      });

      render(<RoleManagement />);

      // Open create modal and fill form
      fireEvent.click(screen.getByText(/Create Role/i));
      fireEvent.change(screen.getByLabelText(/Role Name/i), {
        target: { value: "existing-role" },
      });
      fireEvent.change(screen.getByLabelText(/Display Name/i), {
        target: { value: "Existing Role" },
      });

      // Submit form
      fireEvent.click(screen.getByText(/Create/i));

      await waitFor(() => {
        expect(screen.getByText(/Role already exists/i)).toBeInTheDocument();
      });
    });

    it("should allow setting permissions during role creation", () => {
      render(<RoleManagement />);

      // Open create modal
      fireEvent.click(screen.getByText(/Create Role/i));

      // Should show permission selection interface
      expect(screen.getByText(/Permissions/i)).toBeInTheDocument();
      expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
      expect(screen.getByText(/Tasks/i)).toBeInTheDocument();

      // Should be able to toggle permissions
      const dashboardPermission = screen.getByTestId(
        "permission-dashboard-view-self"
      );
      fireEvent.click(dashboardPermission);

      expect(dashboardPermission).toHaveClass(/selected|enabled|true/);
    });
  });

  describe("Role Editing", () => {
    it("should open edit role modal", () => {
      render(<RoleManagement />);

      const editButton = screen.getByTestId("edit-role-custom-role");
      fireEvent.click(editButton);

      expect(screen.getByText(/Edit Role/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue("Custom Role")).toBeInTheDocument();
    });

    it("should update role successfully", async () => {
      render(<RoleManagement />);

      // Open edit modal
      fireEvent.click(screen.getByTestId("edit-role-custom-role"));

      // Modify description
      const descriptionField = screen.getByLabelText(/Description/i);
      fireEvent.change(descriptionField, {
        target: { value: "Updated description" },
      });

      // Submit changes
      fireEvent.click(screen.getByText(/Save Changes/i));

      await waitFor(() => {
        expect(defaultRolesReturn.updateRole).toHaveBeenCalledWith(
          "custom-role",
          {
            description: "Updated description",
          }
        );
      });
    });

    it("should prevent editing system roles metadata", () => {
      render(<RoleManagement />);

      // Try to edit admin role
      fireEvent.click(screen.getByTestId("edit-role-admin"));

      // Display name and description should be disabled
      expect(screen.getByLabelText(/Display Name/i)).toBeDisabled();
      expect(screen.getByLabelText(/Description/i)).toBeDisabled();

      // But permissions should still be editable
      expect(screen.getByText(/Permissions/i)).toBeInTheDocument();
    });

    it("should show permission matrix in edit modal", () => {
      render(<RoleManagement />);

      fireEvent.click(screen.getByTestId("edit-role-custom-role"));

      // Should show permission matrix
      expect(screen.getByText(/Permission Matrix/i)).toBeInTheDocument();
      expect(screen.getByTestId("permission-matrix")).toBeInTheDocument();
    });
  });

  describe("Role Deletion", () => {
    it("should show delete confirmation modal", () => {
      render(<RoleManagement />);

      const deleteButton = screen.getByTestId("delete-role-custom-role");
      fireEvent.click(deleteButton);

      expect(screen.getByText(/Delete Role/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Are you sure you want to delete/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/This action cannot be undone/i)
      ).toBeInTheDocument();
    });

    it("should delete role successfully", async () => {
      render(<RoleManagement />);

      // Open delete confirmation
      fireEvent.click(screen.getByTestId("delete-role-custom-role"));

      // Confirm deletion
      fireEvent.click(screen.getByText(/Delete/i));

      await waitFor(() => {
        expect(defaultRolesReturn.deleteRole).toHaveBeenCalledWith(
          "custom-role"
        );
      });

      expect(defaultRolesReturn.refreshRoles).toHaveBeenCalled();
    });

    it("should prevent deletion of system roles", () => {
      render(<RoleManagement />);

      // System roles should not have delete buttons
      expect(screen.queryByTestId("delete-role-admin")).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("delete-role-manager")
      ).not.toBeInTheDocument();
    });

    it("should prevent deletion of roles with assigned users", async () => {
      mockUseRoles.mockReturnValue({
        ...defaultRolesReturn,
        deleteRole: vi.fn().mockResolvedValue({
          success: false,
          error: "Cannot delete role. 2 users are assigned to this role.",
          userCount: 2,
        }),
      });

      render(<RoleManagement />);

      // Try to delete role with users
      fireEvent.click(screen.getByTestId("delete-role-custom-role"));
      fireEvent.click(screen.getByText(/Delete/i));

      await waitFor(() => {
        expect(
          screen.getByText(/Cannot delete role.*2 users/i)
        ).toBeInTheDocument();
      });
    });
  });

  describe("Role Reset", () => {
    it("should show reset confirmation for system roles", () => {
      render(<RoleManagement />);

      const resetButton = screen.getByTestId("reset-role-admin");
      fireEvent.click(resetButton);

      expect(screen.getByText(/Reset Role/i)).toBeInTheDocument();
      expect(
        screen.getByText(/reset.*default permissions/i)
      ).toBeInTheDocument();
    });

    it("should reset role permissions successfully", async () => {
      render(<RoleManagement />);

      // Open reset confirmation
      fireEvent.click(screen.getByTestId("reset-role-admin"));

      // Confirm reset
      fireEvent.click(screen.getByText(/Reset/i));

      await waitFor(() => {
        expect(defaultRolesReturn.resetRole).toHaveBeenCalledWith("admin");
      });

      expect(defaultRolesReturn.refreshRoles).toHaveBeenCalled();
    });

    it("should not show reset option for custom roles", () => {
      render(<RoleManagement />);

      // Custom roles should not have reset buttons
      expect(
        screen.queryByTestId("reset-role-custom-role")
      ).not.toBeInTheDocument();
    });
  });

  describe("Filtering and Search", () => {
    it("should filter roles by search term", async () => {
      render(<RoleManagement />);

      const searchInput = screen.getByPlaceholderText(/Search roles/i);
      fireEvent.change(searchInput, { target: { value: "admin" } });

      await waitFor(() => {
        expect(screen.getByText("Administrator")).toBeInTheDocument();
        expect(screen.queryByText("Manager")).not.toBeInTheDocument();
        expect(screen.queryByText("Custom Role")).not.toBeInTheDocument();
      });
    });

    it("should filter roles by type", async () => {
      render(<RoleManagement />);

      const filterSelect = screen.getByLabelText(/Filter by type/i);
      fireEvent.change(filterSelect, { target: { value: "custom" } });

      await waitFor(() => {
        expect(screen.getByText("Custom Role")).toBeInTheDocument();
        expect(screen.queryByText("Administrator")).not.toBeInTheDocument();
        expect(screen.queryByText("Manager")).not.toBeInTheDocument();
      });
    });

    it("should show no results message when no roles match filter", async () => {
      render(<RoleManagement />);

      const searchInput = screen.getByPlaceholderText(/Search roles/i);
      fireEvent.change(searchInput, { target: { value: "nonexistent" } });

      await waitFor(() => {
        expect(screen.getByText(/No roles found/i)).toBeInTheDocument();
      });
    });
  });

  describe("Bulk Operations", () => {
    it("should allow selecting multiple roles", () => {
      render(<RoleManagement />);

      // Should have checkboxes for custom roles
      const customRoleCheckbox = screen.getByTestId("select-role-custom-role");
      fireEvent.click(customRoleCheckbox);

      expect(customRoleCheckbox).toBeChecked();
      expect(screen.getByText(/1 role selected/i)).toBeInTheDocument();
    });

    it("should show bulk actions when roles are selected", () => {
      render(<RoleManagement />);

      // Select a role
      fireEvent.click(screen.getByTestId("select-role-custom-role"));

      // Should show bulk action buttons
      expect(screen.getByText(/Bulk Actions/i)).toBeInTheDocument();
      expect(screen.getByText(/Delete Selected/i)).toBeInTheDocument();
      expect(screen.getByText(/Export Selected/i)).toBeInTheDocument();
    });

    it("should perform bulk delete operation", async () => {
      render(<RoleManagement />);

      // Select role and perform bulk delete
      fireEvent.click(screen.getByTestId("select-role-custom-role"));
      fireEvent.click(screen.getByText(/Delete Selected/i));

      // Should show confirmation
      expect(screen.getByText(/Delete 1 role/i)).toBeInTheDocument();

      fireEvent.click(screen.getByText(/Delete/i));

      await waitFor(() => {
        expect(defaultRolesReturn.deleteRole).toHaveBeenCalledWith(
          "custom-role"
        );
      });
    });

    it("should not allow selecting system roles for bulk operations", () => {
      render(<RoleManagement />);

      // System roles should not have checkboxes
      expect(screen.queryByTestId("select-role-admin")).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("select-role-manager")
      ).not.toBeInTheDocument();
    });
  });

  describe("Role Analytics", () => {
    it("should display role usage statistics", () => {
      render(<RoleManagement />);

      // Should show user counts for each role
      expect(screen.getByText(/1 user/i)).toBeInTheDocument(); // Admin
      expect(screen.getByText(/3 users/i)).toBeInTheDocument(); // Manager
      expect(screen.getByText(/2 users/i)).toBeInTheDocument(); // Custom role
    });

    it("should show permission coverage statistics", () => {
      render(<RoleManagement />);

      // Should show permission percentages
      expect(screen.getByText(/100%/i)).toBeInTheDocument(); // Admin (50/50)
      expect(screen.getByText(/60%/i)).toBeInTheDocument(); // Manager (30/50)
      expect(screen.getByText(/30%/i)).toBeInTheDocument(); // Custom role (15/50)
    });

    it("should provide role comparison view", () => {
      render(<RoleManagement />);

      const compareButton = screen.getByText(/Compare Roles/i);
      fireEvent.click(compareButton);

      expect(screen.getByText(/Role Comparison/i)).toBeInTheDocument();
      expect(screen.getByText(/Select roles to compare/i)).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("should have proper ARIA labels", () => {
      render(<RoleManagement />);

      // Table should have proper labels
      const table = screen.getByRole("table");
      expect(table).toHaveAttribute(
        "aria-label",
        expect.stringContaining("roles")
      );

      // Action buttons should have labels
      const editButton = screen.getByTestId("edit-role-custom-role");
      expect(editButton).toHaveAttribute(
        "aria-label",
        expect.stringContaining("Edit Custom Role")
      );
    });

    it("should support keyboard navigation", () => {
      render(<RoleManagement />);

      // Should be able to navigate through action buttons
      const editButton = screen.getByTestId("edit-role-custom-role");
      editButton.focus();
      expect(document.activeElement).toBe(editButton);

      // Should open modal on Enter
      fireEvent.keyDown(editButton, { key: "Enter" });
      expect(screen.getByText(/Edit Role/i)).toBeInTheDocument();
    });

    it("should announce changes to screen readers", async () => {
      render(<RoleManagement />);

      // Create a new role
      fireEvent.click(screen.getByText(/Create Role/i));
      fireEvent.change(screen.getByLabelText(/Role Name/i), {
        target: { value: "test-role" },
      });
      fireEvent.change(screen.getByLabelText(/Display Name/i), {
        target: { value: "Test Role" },
      });
      fireEvent.click(screen.getByText(/Create/i));

      // Should announce success
      await waitFor(() => {
        const announcement = screen.getByRole("status");
        expect(announcement).toHaveTextContent(/Role created successfully/i);
      });
    });
  });

  describe("Error Handling", () => {
    it("should handle API errors gracefully", async () => {
      mockUseRoles.mockReturnValue({
        ...defaultRolesReturn,
        createRole: vi.fn().mockRejectedValue(new Error("Network error")),
      });

      render(<RoleManagement />);

      // Try to create role
      fireEvent.click(screen.getByText(/Create Role/i));
      fireEvent.change(screen.getByLabelText(/Role Name/i), {
        target: { value: "test-role" },
      });
      fireEvent.change(screen.getByLabelText(/Display Name/i), {
        target: { value: "Test Role" },
      });
      fireEvent.click(screen.getByText(/Create/i));

      await waitFor(() => {
        expect(screen.getByText(/Failed to create role/i)).toBeInTheDocument();
      });
    });

    it("should handle permission loading errors", () => {
      mockUsePermissions.mockReturnValue({
        ...defaultPermissionsReturn,
        loading: false,
        error: "Permission loading failed",
      });

      render(<RoleManagement />);

      expect(
        screen.getByText(/Permission loading failed/i)
      ).toBeInTheDocument();
    });

    it("should handle empty role list", () => {
      mockUseRoles.mockReturnValue({
        ...defaultRolesReturn,
        roles: [],
      });

      render(<RoleManagement />);

      expect(screen.getByText(/No roles available/i)).toBeInTheDocument();
      expect(screen.getByText(/Create your first role/i)).toBeInTheDocument();
    });
  });
});
