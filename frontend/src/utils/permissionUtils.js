/**
 * Permission utility functions for common permission operations
 */

/**
 * Check if user has permission for CRUD operations on a resource
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name (e.g., 'users', 'clients', 'tasks')
 * @returns {Object} Object with CRUD permission flags
 */
export const getCRUDPermissions = (permissions, resource) => {
  const { hasPerm } = permissions;

  return {
    canView:
      hasPerm(`${resource}-view`) ||
      hasPerm(`${resource}-view-all`) ||
      hasPerm(`${resource}-view-team`) ||
      hasPerm(`${resource}-view-self`),
    canCreate: hasPerm(`${resource}-add`) || hasPerm(`${resource}-create`),
    canEdit: hasPerm(`${resource}-edit`) || hasPerm(`${resource}-update`),
    canDelete: hasPerm(`${resource}-delete`),
    canExport: hasPerm(`${resource}-export`),
    canApprove: hasPerm(`${resource}-approve`),
    canViewAll: hasPerm(`${resource}-view-all`),
    canViewTeam: hasPerm(`${resource}-view-team`),
    canViewSelf: hasPerm(`${resource}-view-self`),
  };
};

/**
 * Get the highest access level for a resource
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @returns {string} Access level ('all', 'team', 'self', 'none')
 */
export const getResourceAccessLevel = (permissions, resource) => {
  const { hasPerm } = permissions;

  if (hasPerm(`${resource}-view-all`)) return "all";
  if (hasPerm(`${resource}-view-team`)) return "team";
  if (hasPerm(`${resource}-view-self`)) return "self";
  return "none";
};

/**
 * Check if user can perform bulk operations
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @returns {boolean} Whether user can perform bulk operations
 */
export const canPerformBulkOperations = (permissions, resource) => {
  const { hasPerm, userRole } = permissions;

  return (
    hasPerm(`${resource}-bulk-update`) ||
    hasPerm(`${resource}-bulk-delete`) ||
    userRole === "admin"
  );
};

/**
 * Get available actions for a resource based on permissions
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @returns {Array} Array of available action strings
 */
export const getAvailableActions = (permissions, resource) => {
  const crudPerms = getCRUDPermissions(permissions, resource);
  const actions = [];

  if (crudPerms.canView) actions.push("view");
  if (crudPerms.canCreate) actions.push("create");
  if (crudPerms.canEdit) actions.push("edit");
  if (crudPerms.canDelete) actions.push("delete");
  if (crudPerms.canExport) actions.push("export");
  if (crudPerms.canApprove) actions.push("approve");

  return actions;
};

/**
 * Check if user has admin-level permissions
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @returns {boolean} Whether user has admin permissions
 */
export const isAdmin = (permissions) => {
  return permissions.userRole === "admin";
};

/**
 * Check if user has manager-level permissions
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @returns {boolean} Whether user has manager permissions
 */
export const isManager = (permissions) => {
  const { userRole, hasPerm } = permissions;
  return (
    userRole === "manager" || userRole === "admin" || hasPerm("team-manage")
  );
};

/**
 * Check if user can manage other users
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @returns {boolean} Whether user can manage users
 */
export const canManageUsers = (permissions) => {
  const { hasPerm } = permissions;
  return (
    hasPerm("users-add") ||
    hasPerm("users-edit") ||
    hasPerm("users-delete") ||
    isAdmin(permissions)
  );
};

/**
 * Check if user can manage roles
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @returns {boolean} Whether user can manage roles
 */
export const canManageRoles = (permissions) => {
  const { hasPerm } = permissions;
  return hasPerm("roles-manage") || hasPerm("team-add") || isAdmin(permissions);
};

/**
 * Get permission-based navigation items
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @returns {Array} Array of navigation items the user can access
 */
export const getNavigationItems = (permissions) => {
  const { hasPerm, userRole } = permissions;
  const items = [];

  // Dashboard is always available
  items.push({
    name: "Dashboard",
    path: "/dashboard",
    icon: "dashboard",
    permission: null,
  });

  // Clients
  if (
    hasPerm("clients-view") ||
    hasPerm("clients-view-all") ||
    hasPerm("clients-view-team") ||
    hasPerm("clients-view-self")
  ) {
    items.push({
      name: "Clients",
      path: "/clients",
      icon: "clients",
      permission: "clients-view",
    });
  }

  // Tasks
  if (
    hasPerm("tasks-view") ||
    hasPerm("tasks-view-all") ||
    hasPerm("tasks-view-team") ||
    hasPerm("tasks-view-self")
  ) {
    items.push({
      name: "Tasks",
      path: "/tasks",
      icon: "tasks",
      permission: "tasks-view",
    });
  }

  // Calendar
  if (
    hasPerm("calendar-view") ||
    hasPerm("calendar-view-all") ||
    hasPerm("calendar-view-team") ||
    hasPerm("calendar-view-self")
  ) {
    items.push({
      name: "Calendar",
      path: "/calendar",
      icon: "calendar",
      permission: "calendar-view",
    });
  }

  // Team Management
  if (hasPerm("team-view") || isManager(permissions)) {
    items.push({
      name: "Team",
      path: "/team",
      icon: "team",
      permission: "team-view",
    });
  }

  // Attendance
  if (
    hasPerm("attendance-view") ||
    hasPerm("attendance-view-all") ||
    hasPerm("attendance-view-team") ||
    hasPerm("attendance-view-self")
  ) {
    items.push({
      name: "Attendance",
      path: "/attendance",
      icon: "attendance",
      permission: "attendance-view",
    });
  }

  // Leaves
  if (
    hasPerm("leaves-view") ||
    hasPerm("leaves-view-all") ||
    hasPerm("leaves-view-team") ||
    hasPerm("leaves-view-self")
  ) {
    items.push({
      name: "Leaves",
      path: "/leaves",
      icon: "leaves",
      permission: "leaves-view",
    });
  }

  // Payroll
  if (
    hasPerm("payroll-view") ||
    hasPerm("payroll-view-all") ||
    hasPerm("payroll-view-team") ||
    hasPerm("payroll-view-self")
  ) {
    items.push({
      name: "Payroll",
      path: "/payroll",
      icon: "payroll",
      permission: "payroll-view",
    });
  }

  // Reports
  if (
    hasPerm("reports-view") ||
    hasPerm("reports-view-all") ||
    hasPerm("reports-view-team")
  ) {
    items.push({
      name: "Reports",
      path: "/reports",
      icon: "reports",
      permission: "reports-view",
    });
  }

  // Admin sections
  if (isAdmin(permissions)) {
    items.push({
      name: "Role Management",
      path: "/admin/roles",
      icon: "roles",
      permission: "admin",
    });

    items.push({
      name: "Audit Logs",
      path: "/admin/audit",
      icon: "audit",
      permission: "admin",
    });
  }

  return items;
};

/**
 * Filter data based on user's access level
 * @param {Array} data - Array of data items
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @param {Object} user - Current user object
 * @param {string} ownerField - Field name that contains the owner/creator ID (default: 'createdBy')
 * @param {string} teamField - Field name that contains the team/department ID (default: 'departmentId')
 * @returns {Array} Filtered data array
 */
export const filterDataByAccessLevel = (
  data,
  permissions,
  resource,
  user,
  ownerField = "createdBy",
  teamField = "departmentId"
) => {
  const accessLevel = getResourceAccessLevel(permissions, resource);

  switch (accessLevel) {
    case "all":
      return data;

    case "team":
      return data.filter(
        (item) =>
          item[teamField] === user.departmentId || item[ownerField] === user.id
      );

    case "self":
      return data.filter((item) => item[ownerField] === user.id);

    default:
      return [];
  }
};

/**
 * Get permission-based table columns
 * @param {Array} allColumns - All available columns
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @returns {Array} Filtered columns array
 */
export const getPermissionBasedColumns = (
  allColumns,
  permissions,
  resource
) => {
  return allColumns.filter((column) => {
    if (!column.permission) return true;

    if (typeof column.permission === "string") {
      return permissions.hasPerm(column.permission);
    }

    if (Array.isArray(column.permission)) {
      return column.permission.some((perm) => permissions.hasPerm(perm));
    }

    return true;
  });
};

/**
 * Check if user can access a specific record
 * @param {Object} record - Data record to check
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @param {Object} user - Current user object
 * @param {string} action - Action to check (view, edit, delete)
 * @param {string} ownerField - Field name that contains the owner/creator ID
 * @param {string} teamField - Field name that contains the team/department ID
 * @returns {boolean} Whether user can access the record
 */
export const canAccessRecord = (
  record,
  permissions,
  resource,
  user,
  action = "view",
  ownerField = "createdBy",
  teamField = "departmentId"
) => {
  const { hasPerm } = permissions;

  // Check if user has global permission for this action
  if (hasPerm(`${resource}-${action}-all`)) {
    return true;
  }

  // Check if user has team permission and record belongs to their team
  if (
    hasPerm(`${resource}-${action}-team`) &&
    record[teamField] === user.departmentId
  ) {
    return true;
  }

  // Check if user has self permission and they own the record
  if (hasPerm(`${resource}-${action}-self`) && record[ownerField] === user.id) {
    return true;
  }

  return false;
};

/**
 * Get contextual help text based on user permissions
 * @param {Object} permissions - Permissions object from usePermissions hook
 * @param {string} resource - Resource name
 * @returns {string} Help text explaining user's access level
 */
export const getAccessLevelHelpText = (permissions, resource) => {
  const accessLevel = getResourceAccessLevel(permissions, resource);

  switch (accessLevel) {
    case "all":
      return `You have full access to all ${resource}. You can view, create, edit, and manage all records.`;

    case "team":
      return `You have team-level access to ${resource}. You can view and manage records for your team and department.`;

    case "self":
      return `You have self-access to ${resource}. You can only view and manage your own records.`;

    default:
      return `You don't have access to ${resource}. Contact your administrator if you need access.`;
  }
};
