import { usePermissions } from "../hooks/usePermissions";

/**
 * Data filtering utilities for permission-based access control
 */

/**
 * Filter data based on user's access level and scope
 */
export function filterDataByScope(
  data,
  resource,
  userScope,
  userId,
  teamId,
  clientId
) {
  if (!data || !Array.isArray(data)) return [];

  switch (userScope) {
    case "all":
      return data;

    case "team":
      return data.filter((item) => {
        // Filter by team/department
        if (item.department === teamId) return true;
        if (item.assignedTo?.department === teamId) return true;
        if (item.team === teamId) return true;
        if (item.reportingManager === userId) return true;
        return false;
      });

    case "self":
      return data.filter((item) => {
        // Filter by user ownership
        if (item.userId === userId) return true;
        if (item.assignedTo === userId) return true;
        if (item.createdBy === userId) return true;
        if (item.owner === userId) return true;
        if (item.client === clientId && resource === "tasks") return true; // Client-specific tasks
        return false;
      });

    default:
      return [];
  }
}

/**
 * Apply role-based data masking for sensitive information
 */
export function maskSensitiveData(data, resource, userRole, accessLevel) {
  if (!data) return data;

  const sensitiveFields = {
    users: ["salary", "personalInfo", "bankDetails", "ssn"],
    clients: ["contractValue", "billingInfo", "internalNotes"],
    payroll: ["salary", "bonus", "deductions", "netPay"],
    reports: ["financialData", "profitMargin", "costs"],
    tasks:
      userRole === "client" ? ["internalNotes", "timeTracking", "cost"] : [],
  };

  const fieldsToMask = sensitiveFields[resource] || [];

  if (fieldsToMask.length === 0 || accessLevel === "all") {
    return data;
  }

  const maskValue = (value) => {
    if (typeof value === "number") return "***";
    if (typeof value === "string") return "***";
    return null;
  };

  if (Array.isArray(data)) {
    return data.map((item) => {
      const maskedItem = { ...item };
      fieldsToMask.forEach((field) => {
        if (maskedItem[field] !== undefined) {
          maskedItem[field] = maskValue(maskedItem[field]);
        }
      });
      return maskedItem;
    });
  } else {
    const maskedData = { ...data };
    fieldsToMask.forEach((field) => {
      if (maskedData[field] !== undefined) {
        maskedData[field] = maskValue(maskedData[field]);
      }
    });
    return maskedData;
  }
}

/**
 * Get visible columns based on user permissions
 */
export function getVisibleColumns(allColumns, resource, userRole) {
  const restrictedColumns = {
    users: {
      client: ["salary", "department", "reportingManager", "permissions"],
      employee: ["salary", "permissions"],
      manager: ["permissions"],
    },
    clients: {
      employee: ["contractValue", "billingInfo", "internalNotes"],
      client: ["contractValue", "billingInfo", "internalNotes", "status"],
    },
    tasks: {
      client: [
        "assignedTo",
        "reportingManager",
        "internalNotes",
        "timeTracking",
      ],
    },
    payroll: {
      employee: [], // Employees can see their own payroll
      manager: accessLevel === "self" ? [] : ["bonus", "deductions"], // Managers see team payroll but limited fields
      client: ["salary", "bonus", "deductions", "netPay", "timeTracking"], // Clients see no payroll
    },
  };

  const columnsToHide = restrictedColumns[resource]?.[userRole] || [];

  return allColumns.filter((column) => {
    // Always show basic columns
    if (
      ["name", "title", "status", "createdAt", "actions"].includes(column.key)
    ) {
      return true;
    }

    // Hide restricted columns
    return !columnsToHide.includes(column.key);
  });
}

/**
 * Apply default views and layouts based on role
 */
export function getDefaultViewConfig(resource, userRole, accessLevel) {
  const defaultConfigs = {
    dashboard: {
      admin: { layout: "grid", showAll: true, defaultFilters: {} },
      manager: {
        layout: "grid",
        showAll: false,
        defaultFilters: { scope: "team" },
      },
      employee: {
        layout: "list",
        showAll: false,
        defaultFilters: { scope: "self" },
      },
      client: {
        layout: "simple",
        showAll: false,
        defaultFilters: { scope: "self", type: "project" },
      },
    },
    tasks: {
      admin: { view: "kanban", groupBy: "status", showAssignee: true },
      manager: { view: "kanban", groupBy: "status", showAssignee: true },
      employee: { view: "list", groupBy: "priority", showAssignee: false },
      client: { view: "list", groupBy: "status", showAssignee: false },
    },
    clients: {
      admin: { view: "table", showAll: true, sortBy: "name" },
      manager: { view: "table", showAll: false, sortBy: "lastContact" },
      employee: { view: "cards", showAll: false, sortBy: "name" },
      client: { view: "simple", showAll: false, sortBy: "name" },
    },
    reports: {
      admin: { view: "detailed", showCharts: true, showFinancials: true },
      manager: { view: "summary", showCharts: true, showFinancials: false },
      employee: { view: "personal", showCharts: false, showFinancials: false },
      client: { view: "project", showCharts: false, showFinancials: false },
    },
  };

  return (
    defaultConfigs[resource]?.[userRole] ||
    defaultConfigs[resource]?.employee ||
    {}
  );
}

/**
 * Hook for permission-aware data filtering
 */
export function useDataFiltering(resource) {
  const {
    getAccessLevel,
    userRole,
    user,
    hasPerm,
    canCreate,
    canUpdate,
    canDelete,
    canExport,
  } = usePermissions();

  const accessLevel = getAccessLevel(resource);
  const userId = user?.id || user?._id;
  const teamId = user?.department || user?.team;
  const clientId = user?.client;

  const filterData = (data) => {
    return filterDataByScope(
      data,
      resource,
      accessLevel,
      userId,
      teamId,
      clientId
    );
  };

  const maskData = (data) => {
    return maskSensitiveData(data, resource, userRole, accessLevel);
  };

  const getColumns = (allColumns) => {
    return getVisibleColumns(allColumns, resource, userRole);
  };

  const getViewConfig = () => {
    return getDefaultViewConfig(resource, userRole, accessLevel);
  };

  const getAvailableActions = () => {
    return {
      canCreate: canCreate(resource),
      canUpdate: canUpdate(resource),
      canDelete: canDelete(resource),
      canExport: canExport(resource),
      canView: hasPerm(`${resource}-view`),
      canApprove: hasPerm(`${resource}-approve`),
      canAssign: hasPerm(`${resource}-assign`),
    };
  };

  const processData = (rawData) => {
    let processedData = filterData(rawData);
    processedData = maskData(processedData);
    return processedData;
  };

  return {
    accessLevel,
    userRole,
    filterData,
    maskData,
    getColumns,
    getViewConfig,
    getAvailableActions,
    processData,
  };
}

/**
 * Higher-order component for data filtering
 * Note: This should be used in a .jsx file context
 */
export function withDataFiltering(WrappedComponent, resource) {
  // This function should be imported and used in JSX files
  return function DataFilteredComponent(props) {
    const dataFiltering = useDataFiltering(resource);
    // Return the component with dataFiltering props
    // Usage: const EnhancedComponent = withDataFiltering(MyComponent, 'users');
    return WrappedComponent({ ...props, dataFiltering });
  };
}

/**
 * Utility for creating permission-based table configurations
 */
export function createTableConfig(resource, baseColumns) {
  return function useTableConfig() {
    const { getColumns, getAvailableActions } = useDataFiltering(resource);
    const actions = getAvailableActions();

    const visibleColumns = getColumns(baseColumns);

    // Add actions column if user has any action permissions
    if (actions.canUpdate || actions.canDelete || actions.canView) {
      visibleColumns.push({
        key: "actions",
        label: "Actions",
        render: (item, { onEdit, onDelete, onView }) => {
          // Return action button configurations instead of JSX
          const actionButtons = [];

          if (actions.canView && onView) {
            actionButtons.push({
              key: "view",
              label: "View",
              onClick: () => onView(item),
              className:
                "text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded text-sm font-medium transition-colors",
            });
          }

          if (actions.canUpdate && onEdit) {
            actionButtons.push({
              key: "edit",
              label: "Edit",
              onClick: () => onEdit(item),
              className:
                "text-green-600 hover:text-green-800 hover:bg-green-50 px-2 py-1 rounded text-sm font-medium transition-colors",
            });
          }

          if (actions.canDelete && onDelete) {
            actionButtons.push({
              key: "delete",
              label: "Delete",
              onClick: () => onDelete(item),
              className:
                "text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded text-sm font-medium transition-colors",
            });
          }

          return {
            type: "actions",
            buttons: actionButtons,
            containerClassName: "flex items-center space-x-2",
          };
        },
      });
    }

    return {
      columns: visibleColumns,
      actions,
    };
  };
}

/**
 * Get action buttons configuration for permission-aware rendering
 * Returns button configurations that can be rendered in JSX components
 */
export function getActionButtonsConfig(resource) {
  const { getAvailableActions } = useDataFiltering(resource);
  const actions = getAvailableActions();

  const buttons = [];

  if (actions.canExport) {
    buttons.push({
      key: "export",
      label: "Export",
      className:
        "px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors",
      action: "export",
    });
  }

  if (actions.canCreate) {
    buttons.push({
      key: "add",
      label: "Add New",
      className:
        "px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-medium transition-colors",
      action: "add",
    });
  }

  if (actions.canUpdate) {
    buttons.push({
      key: "bulk",
      label: "Bulk Actions",
      className:
        "px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-medium transition-colors",
      action: "bulk",
    });
  }

  return {
    buttons,
    actions,
    containerClassName: "flex items-center space-x-2",
  };
}

/**
 * Get access level indicator configuration
 * Returns styling and text for access level indicators
 */
export function getAccessLevelIndicatorConfig(resource) {
  const { accessLevel } = useDataFiltering(resource);

  if (!accessLevel) return null;

  const getIndicatorStyle = () => {
    switch (accessLevel) {
      case "all":
        return "bg-green-100 text-green-700 border-green-200";
      case "team":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "self":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return {
    accessLevel,
    text: `${accessLevel.toUpperCase()} Access`,
    className: `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getIndicatorStyle()}`,
    baseClassName:
      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
    styleClassName: getIndicatorStyle(),
  };
}
