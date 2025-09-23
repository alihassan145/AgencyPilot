import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

// Permissions mapping based on role management matrix (legacy client-side fallback for notifications)
const LEGACY_PERMISSIONS = {
  admin: {
    notifications: {
      view: ["All", "Team", "Self"],
      add: true,
      edit: true,
      delete: true,
      export: true,
    },
  },
  manager: {
    notifications: {
      view: ["Team", "Self"],
      add: true,
      edit: true,
      delete: false,
      export: false,
    },
  },
  employee: {
    notifications: {
      view: ["Self"],
      add: true,
      edit: false,
      delete: false,
      export: false,
    },
  },
  client: {
    notifications: {
      view: ["Self"],
      add: false,
      edit: false,
      delete: false,
      export: false,
    },
  },
};

export function usePermissions() {
  const { user } = useAuth();
  const userRole = user?.role || "client";

  // Enhanced state management for server permissions
  const [serverPerms, setServerPerms] = useState(null);
  const [availableActions, setAvailableActions] = useState({});
  const [permissionStats, setPermissionStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    api
      .get("/permissions/my")
      .then(({ data }) => {
        if (!mounted) return;

        // Enhanced response structure from server
        if (data.permissions) {
          setServerPerms(data.permissions);
          setAvailableActions(data.availableActions || {});
          setPermissionStats({
            permissionCount: data.permissionCount || 0,
            totalPermissions: data.totalPermissions || 0,
            role: data.role,
          });
        } else {
          // Fallback for old response format
          setServerPerms(data || {});
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.message || "Failed to load permissions");
        setServerPerms(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [userRole]); // Re-fetch when role changes

  // Internal helpers for alias expansion
  const hasServerFlag = (key) =>
    Boolean(serverPerms && serverPerms[key] === true);

  // Generic alias: '<feature>-view' maps to any of '<feature>-view-all|team|self'
  const expandViewAlias = (key) => {
    const m = /^([a-z0-9-]+)-view$/i.exec(key);
    if (!m) return [];
    const base = m[1];
    return [`${base}-view-all`, `${base}-view-team`, `${base}-view-self`];
  };

  // Special-case aliases (extend as needed)
  const expandSpecialAliases = (key) => {
    if (key === "settings-view") {
      // any settings capability implies basic view access
      return [
        "settings-view",
        "settings-edit",
        "settings-manage-roles",
        "settings-manage-permissions",
      ];
    }
    return [];
  };

  // Enhanced permission checking with caching and bulk operations
  const hasPerm = (key) => {
    if (hasServerFlag(key)) return true;
    const aliases = [...expandViewAlias(key), ...expandSpecialAliases(key)];
    if (aliases.length) return aliases.some((k) => hasServerFlag(k));
    return false;
  };

  // Bulk permission checking
  const hasAllPerms = (keys = []) => keys.every((k) => hasPerm(k));
  const hasAnyPerm = (keys = []) => keys.some((k) => hasPerm(k));

  // Check multiple permissions at once (with server call for complex checks)
  const checkMultiplePermissions = async (permissions) => {
    try {
      const { data } = await api.post("/permissions/check", { permissions });
      return data.results;
    } catch (err) {
      console.error("Failed to check multiple permissions:", err);
      // Fallback to local checking
      const results = {};
      permissions.forEach((perm) => {
        results[perm] = hasPerm(perm);
      });
      return results;
    }
  };

  // Optimistic permission updates
  const updatePermissionsOptimistically = (newPermissions) => {
    // Store current permissions for rollback
    const previousPerms = serverPerms;

    // Optimistically update permissions
    setServerPerms((prev) => ({ ...prev, ...newPermissions }));

    // Return rollback function
    return () => {
      setServerPerms(previousPerms);
    };
  };

  // Batch permission checks with caching
  const batchPermissionCheck = async (permissions, useCache = true) => {
    const cacheKey = `batch:${permissions.sort().join(",")}`;

    // Check cache first if enabled
    if (useCache && window.permissionCache) {
      const cached = window.permissionCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < 60000) {
        // 1 minute cache
        return cached.results;
      }
    }

    try {
      const results = await checkMultiplePermissions(permissions);

      // Cache results
      if (useCache) {
        if (!window.permissionCache) {
          window.permissionCache = new Map();
        }
        window.permissionCache.set(cacheKey, {
          results,
          timestamp: Date.now(),
        });
      }

      return results;
    } catch (error) {
      console.error("Batch permission check failed:", error);
      // Fallback to individual checks
      const results = {};
      permissions.forEach((perm) => {
        results[perm] = hasPerm(perm);
      });
      return results;
    }
  };

  // Enhanced scope and action helpers
  const getServerViewScopes = (feature) => {
    const scopes = [];
    if (hasServerFlag(`${feature}-view-all`)) scopes.push("All");
    if (hasServerFlag(`${feature}-view-team`)) scopes.push("Team");
    if (hasServerFlag(`${feature}-view-self`)) scopes.push("Self");
    return scopes;
  };

  // Get available actions for a resource
  const getAvailableActions = (resource) => {
    const actions = [];
    const actionTypes = ["view", "add", "edit", "delete", "export", "approve"];

    actionTypes.forEach((action) => {
      if (hasPerm(`${resource}-${action}`)) {
        actions.push(action);
      }
    });

    return actions;
  };

  // Get highest access level for a resource
  const getAccessLevel = (resource) => {
    if (hasPerm(`${resource}-view-all`)) return "all";
    if (hasPerm(`${resource}-view-team`)) return "team";
    if (hasPerm(`${resource}-view-self`)) return "self";
    return "none";
  };

  // Check if user can perform CRUD operations
  const canCreate = (resource) => hasPerm(`${resource}-add`);
  const canRead = (resource, scope = "self") =>
    hasPerm(`${resource}-view-${scope}`);
  const canUpdate = (resource) => hasPerm(`${resource}-edit`);
  const canDelete = (resource) => hasPerm(`${resource}-delete`);
  const canExport = (resource) => hasPerm(`${resource}-export`);

  // Role-based UI helpers
  const isAdmin = () => userRole === "admin";
  const isManager = () => userRole === "manager";
  const isEmployee = () => userRole === "employee";
  const isClient = () => userRole === "client";

  // Permission summary helpers
  const getPermissionSummary = () => {
    if (!serverPerms) return null;

    const total = Object.keys(serverPerms).length;
    const granted = Object.values(serverPerms).filter((p) => p === true).length;

    return {
      total,
      granted,
      denied: total - granted,
      percentage: total > 0 ? Math.round((granted / total) * 100) : 0,
    };
  };

  // Legacy notification helpers (kept for backward compatibility in components)
  const rolePermissions = LEGACY_PERMISSIONS[userRole] || {};
  const hasPermission = (feature, action) => {
    const featurePerms = rolePermissions[feature];
    if (!featurePerms) return false;
    return featurePerms[action] === true;
  };
  const getViewScope = (feature) => {
    const featurePerms = rolePermissions[feature];
    if (!featurePerms) return [];
    return featurePerms.view || [];
  };
  const canViewScope = (feature, scope) =>
    getViewScope(feature).includes(scope);

  return {
    // Core state
    user,
    userRole,
    loading,
    error,
    serverPerms,
    availableActions,
    permissionStats,

    // Enhanced permission checking
    hasPerm,
    hasAllPerms,
    hasAnyPerm,
    checkMultiplePermissions,
    updatePermissionsOptimistically,
    batchPermissionCheck,

    // Resource-specific helpers
    getServerViewScopes,
    getAvailableActions,
    getAccessLevel,

    // CRUD operation helpers
    canCreate,
    canRead,
    canUpdate,
    canDelete,
    canExport,

    // Role checking helpers
    isAdmin,
    isManager,
    isEmployee,
    isClient,

    // Summary and stats
    getPermissionSummary,

    // Legacy helpers for backward compatibility
    hasPermission,
    getViewScope,
    canViewScope,
    anyPerm: hasAnyPerm, // Alias for backward compatibility

    // Specific notification helpers (legacy)
    canCreateNotification: () => hasPermission("notifications", "add"),
    canEditNotification: () => hasPermission("notifications", "edit"),
    canDeleteNotification: () => hasPermission("notifications", "delete"),
    canExportNotifications: () => hasPermission("notifications", "export"),
    notificationViewScopes: () => getViewScope("notifications"),
  };
}
