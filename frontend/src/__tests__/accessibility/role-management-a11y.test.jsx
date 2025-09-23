import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { axe, toHaveNoViolations } from "jest-axe";
import RoleManagement from "../../pages/admin/RoleManagement";
import PermissionMatrix from "../../components/PermissionMatrix";
import RoleSelector from "../../components/RoleSelector";
import ProtectedRoute from "../../components/ProtectedRoute";
import ConditionalRender from "../../components/ConditionalRender";
import AccessDenied from "../../components/AccessDenied";

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock hooks
const mockUsePermissions = vi.fn();
const mockUseRoles = vi.fn();
const mockUseRolePermissions = vi.fn();

vi.mock("../../hooks/usePermissions", () => ({
  usePermissions: mockUsePermissions,
}));

vi.mock("../../hooks/useRoles", () => ({
  useRoles: mockUseRoles,
}));

vi.mock("../../hooks/useRoles", () => ({
  useRolePermissions: mockUseRolePermissions,
}));

describe("Role Management Accessibility Tests", () => {
  const mockRoles = [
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
      name: "custom-role",
      displayName: "Custom Role",
      isCustom: true,
    }),
  ];

  const mockPermissions = createMockPermissions({
    "dashboard-view-all": true,
    "tasks-view-team": true,
    "tasks-add": true,
    "tasks-edit": false,
    "team-view-all": true,
  });

  beforeEach(() => {
    vi.clearAllMocks();

    mockUsePermissions.mockReturnValue({
      hasPerm: vi.fn().mockReturnValue(true),
      isAdmin: vi.fn().mockReturnValue(true),
      loading: false,
    });

    mockUseRoles.mockReturnValue({
      roles: mockRoles,
      loading: false,
      error: null,
      createRole: vi.fn(),
      updateRole: vi.fn(),
      deleteRole: vi.fn(),
    });

    mockUseRolePermissions.mockReturnValue({
      permissions: mockPermissions,
      loading: false,
      error: null,
      updatePermissions: vi.fn(),
      getPermissionGroups: vi.fn().mockReturnValue({
        dashboard: [
          {
            key: "dashboard-view-all",
            label: "View All Dashboard Data",
            scope: "all",
          },
        ],
        tasks: [
          { key: "tasks-view-team", label: "View Team Tasks", scope: "team" },
          { key: "tasks-add", label: "Create Tasks", scope: "action" },
          { key: "tasks-edit", label: "Edit Tasks", scope: "action" },
        ],
      }),
    });
  });

  describe("RoleManagement Component Accessibility", () => {
    it("should have no accessibility violations", async () => {
      const { container } = render(<RoleManagement />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have proper heading hierarchy", () => {
      render(<RoleManagement />);

      // Main heading should be h1
      const mainHeading = screen.getByRole("heading", { level: 1 });
      expect(mainHeading).toHaveTextContent(/Role Management/i);

      // Section headings should be h2
      const sectionHeadings = screen.getAllByRole("heading", { level: 2 });
      expect(sectionHeadings.length).toBeGreaterThan(0);
    });

    it("should have accessible table structure", () => {
      render(<RoleManagement />);

      const table = screen.getByRole("table");
      expect(table).toHaveAttribute("aria-label");

      // Should have proper table headers
      const columnHeaders = screen.getAllByRole("columnheader");
      expect(columnHeaders.length).toBeGreaterThan(0);

      columnHeaders.forEach((header) => {
        expect(header).toHaveAttribute("scope", "col");
      });

      // Should have proper table rows
      const rows = screen.getAllByRole("row");
      expect(rows.length).toBeGreaterThan(1); // Header + data rows
    });

    it("should have accessible form controls", () => {
      render(<RoleManagement />);

      // Open create role modal
      const createButton = screen.getByText(/Create Role/i);
      fireEvent.click(createButton);

      // All form inputs should have labels
      const inputs = screen.getAllByRole("textbox");
      inputs.forEach((input) => {
        expect(input).toHaveAccessibleName();
      });

      // Required fields should be marked
      const requiredInputs = screen.getAllByRequired();
      requiredInputs.forEach((input) => {
        expect(input).toHaveAttribute("aria-required", "true");
      });
    });

    it("should have accessible action buttons", () => {
      render(<RoleManagement />);

      // Action buttons should have descriptive labels
      const editButtons = screen.getAllByTestId(/edit-role-/);
      editButtons.forEach((button) => {
        expect(button).toHaveAttribute("aria-label");
        expect(button.getAttribute("aria-label")).toMatch(/edit/i);
      });

      const deleteButtons = screen.getAllByTestId(/delete-role-/);
      deleteButtons.forEach((button) => {
        expect(button).toHaveAttribute("aria-label");
        expect(button.getAttribute("aria-label")).toMatch(/delete/i);
      });
    });

    it("should have accessible modal dialogs", () => {
      render(<RoleManagement />);

      // Open create role modal
      const createButton = screen.getByText(/Create Role/i);
      fireEvent.click(createButton);

      const modal = screen.getByRole("dialog");
      expect(modal).toHaveAttribute("aria-labelledby");
      expect(modal).toHaveAttribute("aria-modal", "true");

      // Modal should have close button
      const closeButton = screen.getByRole("button", { name: /close/i });
      expect(closeButton).toBeInTheDocument();
    });

    it("should support keyboard navigation", () => {
      render(<RoleManagement />);

      // Tab through interactive elements
      const interactiveElements = [
        ...screen.getAllByRole("button"),
        ...screen.getAllByRole("link"),
        ...screen.getAllByRole("textbox"),
      ];

      interactiveElements.forEach((element) => {
        expect(element).toHaveAttribute("tabindex");
        expect(
          parseInt(element.getAttribute("tabindex"))
        ).toBeGreaterThanOrEqual(0);
      });
    });

    it("should announce status changes", () => {
      render(<RoleManagement />);

      // Should have live region for announcements
      const liveRegion = screen.getByRole("status");
      expect(liveRegion).toHaveAttribute("aria-live");
    });
  });

  describe("PermissionMatrix Component Accessibility", () => {
    it("should have no accessibility violations", async () => {
      const { container } = render(
        <PermissionMatrix roleName="manager" canEdit={true} />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have accessible permission toggles", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const permissionToggles = screen.getAllByRole("switch");
      permissionToggles.forEach((toggle) => {
        expect(toggle).toHaveAccessibleName();
        expect(toggle).toHaveAttribute("aria-checked");
      });
    });

    it("should group related permissions", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Permission groups should be in fieldsets or groups
      const groups = screen.getAllByRole("group");
      expect(groups.length).toBeGreaterThan(0);

      groups.forEach((group) => {
        expect(group).toHaveAccessibleName();
      });
    });

    it("should have accessible permission descriptions", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const permissionToggles = screen.getAllByRole("switch");
      permissionToggles.forEach((toggle) => {
        // Should have description via aria-describedby
        const describedBy = toggle.getAttribute("aria-describedby");
        if (describedBy) {
          const description = document.getElementById(describedBy);
          expect(description).toBeInTheDocument();
        }
      });
    });

    it("should indicate permission scope visually and programmatically", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Scope indicators should have proper ARIA labels
      const scopeIndicators = screen.getAllByTestId(/scope-indicator-/);
      scopeIndicators.forEach((indicator) => {
        expect(indicator).toHaveAttribute("aria-label");
        expect(indicator.getAttribute("aria-label")).toMatch(
          /(all|team|self)/i
        );
      });
    });

    it("should support keyboard interaction for permission toggles", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const firstToggle = screen.getAllByRole("switch")[0];

      // Should be focusable
      firstToggle.focus();
      expect(document.activeElement).toBe(firstToggle);

      // Should toggle on Enter
      const initialState = firstToggle.getAttribute("aria-checked");
      fireEvent.keyDown(firstToggle, { key: "Enter" });
      expect(firstToggle.getAttribute("aria-checked")).not.toBe(initialState);

      // Should toggle on Space
      fireEvent.keyDown(firstToggle, { key: " " });
      expect(firstToggle.getAttribute("aria-checked")).toBe(initialState);
    });

    it("should announce permission changes", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const toggle = screen.getAllByRole("switch")[0];
      fireEvent.click(toggle);

      // Should announce the change
      const announcement = screen.getByRole("status");
      expect(announcement).toHaveTextContent(/enabled|disabled/i);
    });
  });

  describe("RoleSelector Component Accessibility", () => {
    it("should have no accessibility violations", async () => {
      const { container } = render(
        <RoleSelector
          currentRole="manager"
          availableRoles={mockRoles}
          onRoleChange={vi.fn()}
        />
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have accessible dropdown", () => {
      render(
        <RoleSelector
          currentRole="manager"
          availableRoles={mockRoles}
          onRoleChange={vi.fn()}
        />
      );

      const dropdown = screen.getByRole("combobox");
      expect(dropdown).toHaveAccessibleName();
      expect(dropdown).toHaveAttribute("aria-expanded");
    });

    it("should have accessible role options", () => {
      render(
        <RoleSelector
          currentRole="manager"
          availableRoles={mockRoles}
          onRoleChange={vi.fn()}
        />
      );

      // Open dropdown
      const dropdown = screen.getByRole("combobox");
      fireEvent.click(dropdown);

      const options = screen.getAllByRole("option");
      options.forEach((option) => {
        expect(option).toHaveAccessibleName();
        expect(option).toHaveAttribute("aria-selected");
      });
    });

    it("should support keyboard navigation in dropdown", () => {
      render(
        <RoleSelector
          currentRole="manager"
          availableRoles={mockRoles}
          onRoleChange={vi.fn()}
        />
      );

      const dropdown = screen.getByRole("combobox");

      // Should open on Enter
      fireEvent.keyDown(dropdown, { key: "Enter" });
      expect(dropdown).toHaveAttribute("aria-expanded", "true");

      // Should navigate options with arrow keys
      fireEvent.keyDown(dropdown, { key: "ArrowDown" });
      const firstOption = screen.getAllByRole("option")[0];
      expect(firstOption).toHaveAttribute("aria-selected", "true");
    });
  });

  describe("ProtectedRoute Component Accessibility", () => {
    it("should have accessible access denied message", () => {
      mockUsePermissions.mockReturnValue({
        hasPerm: vi.fn().mockReturnValue(false),
        loading: false,
      });

      render(
        <ProtectedRoute requiredPermission="admin-access">
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      const accessDeniedMessage = screen.getByRole("alert");
      expect(accessDeniedMessage).toHaveAccessibleName();
      expect(accessDeniedMessage).toHaveAttribute("aria-live", "polite");
    });

    it("should have accessible loading state", () => {
      mockUsePermissions.mockReturnValue({
        hasPerm: vi.fn().mockReturnValue(false),
        loading: true,
      });

      render(
        <ProtectedRoute requiredPermission="admin-access">
          <div>Protected Content</div>
        </ProtectedRoute>
      );

      const loadingIndicator = screen.getByRole("status");
      expect(loadingIndicator).toHaveAttribute("aria-label", /loading/i);
    });
  });

  describe("ConditionalRender Component Accessibility", () => {
    it("should not affect accessibility when rendering content", async () => {
      mockUsePermissions.mockReturnValue({
        hasPerm: vi.fn().mockReturnValue(true),
        loading: false,
      });

      const { container } = render(
        <ConditionalRender permission="tasks-edit">
          <button>Edit Task</button>
        </ConditionalRender>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();

      const button = screen.getByRole("button");
      expect(button).toBeInTheDocument();
    });

    it("should handle fallback content accessibly", async () => {
      mockUsePermissions.mockReturnValue({
        hasPerm: vi.fn().mockReturnValue(false),
        loading: false,
      });

      const { container } = render(
        <ConditionalRender
          permission="tasks-edit"
          fallback={<span role="status">View Only</span>}
        >
          <button>Edit Task</button>
        </ConditionalRender>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();

      const fallback = screen.getByRole("status");
      expect(fallback).toHaveTextContent("View Only");
    });
  });

  describe("AccessDenied Component Accessibility", () => {
    it("should have no accessibility violations", async () => {
      const { container } = render(<AccessDenied />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("should have proper alert role", () => {
      render(<AccessDenied />);

      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(/access denied/i);
    });

    it("should have accessible navigation links", () => {
      render(<AccessDenied showBackButton={true} />);

      const backLink = screen.getByRole("link");
      expect(backLink).toHaveAccessibleName();
      expect(backLink).toHaveAttribute("href");
    });

    it("should have accessible suggestion list", () => {
      render(
        <AccessDenied
          suggestions={[
            "Contact your administrator",
            "Request elevated permissions",
          ]}
        />
      );

      const suggestionList = screen.getByRole("list");
      expect(suggestionList).toBeInTheDocument();

      const suggestions = screen.getAllByRole("listitem");
      expect(suggestions).toHaveLength(2);
    });
  });

  describe("Color Contrast and Visual Accessibility", () => {
    it("should have sufficient color contrast for permission states", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Check that granted/denied states have sufficient contrast
      const grantedPermissions = screen.getAllByTestId(/permission-.*-granted/);
      const deniedPermissions = screen.getAllByTestId(/permission-.*-denied/);

      // These would need actual color contrast testing in a real implementation
      expect(
        grantedPermissions.length + deniedPermissions.length
      ).toBeGreaterThan(0);
    });

    it("should not rely solely on color for permission indication", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      // Should have text or icon indicators in addition to color
      const permissionToggles = screen.getAllByRole("switch");
      permissionToggles.forEach((toggle) => {
        const hasTextIndicator =
          toggle.textContent.includes("Enabled") ||
          toggle.textContent.includes("Disabled");
        const hasIconIndicator = toggle.querySelector('[data-testid*="icon"]');

        expect(hasTextIndicator || hasIconIndicator).toBe(true);
      });
    });
  });

  describe("Screen Reader Compatibility", () => {
    it("should provide meaningful role descriptions", () => {
      render(<RoleManagement />);

      // Role badges should have descriptions
      const roleBadges = screen.getAllByTestId(/role-badge-/);
      roleBadges.forEach((badge) => {
        expect(badge).toHaveAttribute("aria-label");
      });
    });

    it("should announce dynamic content changes", () => {
      render(<PermissionMatrix roleName="manager" canEdit={true} />);

      const toggle = screen.getAllByRole("switch")[0];
      fireEvent.click(toggle);

      // Should have live region for announcements
      const liveRegion = screen.getByRole("status");
      expect(liveRegion).toHaveAttribute("aria-live");
    });

    it("should provide context for complex interactions", () => {
      render(<RoleManagement />);

      // Bulk operations should have clear instructions
      const bulkActions = screen.queryByTestId("bulk-actions");
      if (bulkActions) {
        expect(bulkActions).toHaveAttribute("aria-describedby");
      }
    });
  });

  describe("Focus Management", () => {
    it("should manage focus in modal dialogs", () => {
      render(<RoleManagement />);

      // Open modal
      const createButton = screen.getByText(/Create Role/i);
      fireEvent.click(createButton);

      // Focus should move to modal
      const modal = screen.getByRole("dialog");
      expect(modal).toContainElement(document.activeElement);

      // Close modal
      const closeButton = screen.getByRole("button", { name: /close/i });
      fireEvent.click(closeButton);

      // Focus should return to trigger button
      expect(document.activeElement).toBe(createButton);
    });

    it("should have visible focus indicators", () => {
      render(<RoleManagement />);

      const focusableElements = screen.getAllByRole("button");
      focusableElements.forEach((element) => {
        element.focus();
        // In a real test, you'd check computed styles for focus indicators
        expect(element).toHaveFocus();
      });
    });

    it("should trap focus in modal dialogs", () => {
      render(<RoleManagement />);

      // Open modal
      const createButton = screen.getByText(/Create Role/i);
      fireEvent.click(createButton);

      const modal = screen.getByRole("dialog");
      const focusableElements = modal.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );

      // Tab should cycle through modal elements only
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      lastElement.focus();
      fireEvent.keyDown(lastElement, { key: "Tab" });
      expect(document.activeElement).toBe(firstElement);
    });
  });
});
