import React from "react";
import { usePermissions } from "../hooks/usePermissions";
import AccessDenied from "./AccessDenied";

/**
 * AccessControlWrapper - A comprehensive wrapper component for implementing
 * permission-based access control across all pages and components
 */
export default function AccessControlWrapper({
  children,
  requiredPermissions = [],
  requireAll = false,
  fallback = null,
  showAccessDenied = true,
  resource = null,
  action = null,
  scope = null,
  customCheck = null,
}) {
  const { hasPerm, hasAllPerms, hasAnyPerm, getAccessLevel, loading } =
    usePermissions();

  // Show loading state while permissions are being fetched
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Custom permission check function
  if (customCheck && typeof customCheck === "function") {
    const hasAccess = customCheck({
      hasPerm,
      hasAllPerms,
      hasAnyPerm,
      getAccessLevel,
    });
    if (!hasAccess) {
      return (
        fallback ||
        (showAccessDenied ? <AccessDenied resource={resource} /> : null)
      );
    }
    return children;
  }

  // Resource-based permission check (e.g., resource="clients", action="view", scope="team")
  if (resource && action) {
    const permissionKey = scope
      ? `${resource}-${action}-${scope}`
      : `${resource}-${action}`;
    if (!hasPerm(permissionKey)) {
      return (
        fallback ||
        (showAccessDenied ? (
          <AccessDenied resource={resource} action={action} scope={scope} />
        ) : null)
      );
    }
    return children;
  }

  // Array-based permission check
  if (requiredPermissions.length > 0) {
    const hasAccess = requireAll
      ? hasAllPerms(requiredPermissions)
      : hasAnyPerm(requiredPermissions);

    if (!hasAccess) {
      return (
        fallback ||
        (showAccessDenied ? (
          <AccessDenied permissions={requiredPermissions} />
        ) : null)
      );
    }
  }

  return children;
}

/**
 * Higher-order component for wrapping pages with access control
 */
export function withAccessControl(WrappedComponent, accessConfig = {}) {
  return function AccessControlledComponent(props) {
    return (
      <AccessControlWrapper {...accessConfig}>
        <WrappedComponent {...props} />
      </AccessControlWrapper>
    );
  };
}

/**
 * Hook for conditional rendering based on permissions
 */
export function useAccessControl() {
  const {
    hasPerm,
    hasAllPerms,
    hasAnyPerm,
    getAccessLevel,
    isAdmin,
    isManager,
    isEmployee,
    isClient,
  } = usePermissions();

  const checkAccess = (config) => {
    const {
      permissions = [],
      requireAll = false,
      resource = null,
      action = null,
      scope = null,
      customCheck = null,
      roleCheck = null,
    } = config;

    // Role-based check
    if (roleCheck) {
      switch (roleCheck) {
        case "admin":
          return isAdmin();
        case "manager":
          return isManager();
        case "employee":
          return isEmployee();
        case "client":
          return isClient();
        case "admin-or-manager":
          return isAdmin() || isManager();
        case "not-client":
          return !isClient();
        default:
          return false;
      }
    }

    // Custom check function
    if (customCheck && typeof customCheck === "function") {
      return customCheck({ hasPerm, hasAllPerms, hasAnyPerm, getAccessLevel });
    }

    // Resource-based check
    if (resource && action) {
      const permissionKey = scope
        ? `${resource}-${action}-${scope}`
        : `${resource}-${action}`;
      return hasPerm(permissionKey);
    }

    // Array-based permission check
    if (permissions.length > 0) {
      return requireAll ? hasAllPerms(permissions) : hasAnyPerm(permissions);
    }

    return true;
  };

  return { checkAccess };
}

/**
 * Component for conditionally rendering action buttons based on permissions
 */
export function ActionButton({
  children,
  onClick,
  resource,
  action,
  scope = null,
  permissions = [],
  requireAll = false,
  className = "",
  disabled = false,
  ...props
}) {
  const { checkAccess } = useAccessControl();

  const hasAccess = checkAccess({
    resource,
    action,
    scope,
    permissions,
    requireAll,
  });

  if (!hasAccess) {
    return null;
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${className} ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      }`}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Component for conditionally rendering content based on access level
 */
export function ScopeBasedContent({
  resource,
  children,
  allContent = null,
  teamContent = null,
  selfContent = null,
  noAccessContent = null,
}) {
  const { getAccessLevel } = usePermissions();
  const accessLevel = getAccessLevel(resource);

  switch (accessLevel) {
    case "all":
      return allContent || children;
    case "team":
      return teamContent || children;
    case "self":
      return selfContent || children;
    default:
      return noAccessContent || null;
  }
}

/**
 * Component for rendering permission-based table columns
 */
export function PermissionBasedColumns({
  columns,
  data,
  onEdit = null,
  onDelete = null,
  onView = null,
  resource = null,
}) {
  const { checkAccess } = useAccessControl();

  const canEdit = resource
    ? checkAccess({ resource, action: "edit" })
    : !!onEdit;
  const canDelete = resource
    ? checkAccess({ resource, action: "delete" })
    : !!onDelete;
  const canView = resource
    ? checkAccess({ resource, action: "view" })
    : !!onView;

  const actionColumn = {
    key: "actions",
    label: "Actions",
    render: (item) => (
      <div className="flex items-center space-x-2">
        {canView && onView && (
          <button
            onClick={() => onView(item)}
            className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded text-sm font-medium transition-colors"
          >
            👁️ View
          </button>
        )}
        {canEdit && onEdit && (
          <button
            onClick={() => onEdit(item)}
            className="text-green-600 hover:text-green-800 hover:bg-green-50 px-2 py-1 rounded text-sm font-medium transition-colors"
          >
            ✏️ Edit
          </button>
        )}
        {canDelete && onDelete && (
          <button
            onClick={() => onDelete(item)}
            className="text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded text-sm font-medium transition-colors"
          >
            🗑️ Delete
          </button>
        )}
        {!canView && !canEdit && !canDelete && (
          <span className="text-gray-400 text-sm italic">No actions</span>
        )}
      </div>
    ),
  };

  const allColumns = [...columns];
  if (canEdit || canDelete || canView) {
    allColumns.push(actionColumn);
  }

  return { columns: allColumns, hasActions: canEdit || canDelete || canView };
}
