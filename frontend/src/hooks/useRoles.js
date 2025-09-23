import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";

export function useRoles() {
  const { user } = useAuth();
  const [roles, setRoles] = useState([]);
  const [roleStats, setRoleStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch all roles with metadata
  const fetchRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data } = await api.get("/roles");
      setRoles(data || []);
    } catch (err) {
      setError(err.message || "Failed to fetch roles");
      console.error("Error fetching roles:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch role statistics
  const fetchRoleStats = useCallback(async () => {
    try {
      const { data } = await api.get("/roles/stats");
      setRoleStats(data);
    } catch (err) {
      console.error("Error fetching role stats:", err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    if (user?.role === "admin") {
      fetchRoles();
      fetchRoleStats();
    }
  }, [user?.role, fetchRoles, fetchRoleStats]);

  // Create a new role
  const createRole = useCallback(
    async (roleData) => {
      try {
        const { data } = await api.post("/roles", roleData);
        setRoles((prev) => [...prev, data]);
        await fetchRoleStats(); // Refresh stats
        return { success: true, data };
      } catch (err) {
        const errorMessage =
          err.response?.data?.message || err.message || "Failed to create role";
        return { success: false, error: errorMessage };
      }
    },
    [fetchRoleStats]
  );

  // Update an existing role
  const updateRole = useCallback(
    async (roleName, updates) => {
      try {
        const { data } = await api.put(`/roles/${roleName}`, updates);
        setRoles((prev) =>
          prev.map((role) =>
            role.name === roleName ? { ...role, ...data } : role
          )
        );
        await fetchRoleStats(); // Refresh stats
        return { success: true, data };
      } catch (err) {
        const errorMessage =
          err.response?.data?.message || err.message || "Failed to update role";
        return { success: false, error: errorMessage };
      }
    },
    [fetchRoleStats]
  );

  // Delete a role
  const deleteRole = useCallback(
    async (roleName) => {
      try {
        await api.delete(`/roles/${roleName}`);
        setRoles((prev) => prev.filter((role) => role.name !== roleName));
        await fetchRoleStats(); // Refresh stats
        return { success: true };
      } catch (err) {
        const errorMessage =
          err.response?.data?.message || err.message || "Failed to delete role";
        return { success: false, error: errorMessage };
      }
    },
    [fetchRoleStats]
  );

  // Reset role to defaults
  const resetRole = useCallback(async (roleName) => {
    try {
      const { data } = await api.post(`/roles/${roleName}/reset`);
      setRoles((prev) =>
        prev.map((role) =>
          role.name === roleName
            ? { ...role, permissions: data.permissions }
            : role
        )
      );
      return { success: true, data };
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || err.message || "Failed to reset role";
      return { success: false, error: errorMessage };
    }
  }, []);

  // Get role by name
  const getRoleByName = useCallback(
    (roleName) => {
      return roles.find((role) => role.name === roleName);
    },
    [roles]
  );

  // Get roles by type (system vs custom)
  const getSystemRoles = useCallback(() => {
    return roles.filter((role) => !role.isCustom);
  }, [roles]);

  const getCustomRoles = useCallback(() => {
    return roles.filter((role) => role.isCustom);
  }, [roles]);

  // Role color helpers
  const getRoleColor = useCallback(
    (roleName) => {
      const role = getRoleByName(roleName);
      return role?.color || "blue";
    },
    [getRoleByName]
  );

  const getRoleDisplayName = useCallback(
    (roleName) => {
      const role = getRoleByName(roleName);
      return (
        role?.displayName ||
        roleName.charAt(0).toUpperCase() + roleName.slice(1)
      );
    },
    [getRoleByName]
  );

  // Permission analysis helpers
  const getRolePermissionCount = useCallback(
    (roleName) => {
      const role = getRoleByName(roleName);
      return {
        granted: role?.permissionCount || 0,
        total: role?.totalPermissions || 0,
        percentage:
          role?.totalPermissions > 0
            ? Math.round((role.permissionCount / role.totalPermissions) * 100)
            : 0,
      };
    },
    [getRoleByName]
  );

  // Role comparison helpers
  const compareRoles = useCallback(
    (role1Name, role2Name) => {
      const role1 = getRoleByName(role1Name);
      const role2 = getRoleByName(role2Name);

      if (!role1 || !role2) return null;

      return {
        role1: {
          name: role1.name,
          displayName: role1.displayName,
          permissionCount: role1.permissionCount,
          userCount: role1.userCount,
        },
        role2: {
          name: role2.name,
          displayName: role2.displayName,
          permissionCount: role2.permissionCount,
          userCount: role2.userCount,
        },
        permissionDifference: Math.abs(
          role1.permissionCount - role2.permissionCount
        ),
        userDifference: Math.abs(role1.userCount - role2.userCount),
      };
    },
    [getRoleByName]
  );

  // Role hierarchy helpers
  const getRoleHierarchy = useCallback(() => {
    const hierarchy = ["admin", "manager", "employee", "client"];
    return hierarchy
      .map((roleName) => ({
        name: roleName,
        ...getRoleByName(roleName),
        level: hierarchy.indexOf(roleName),
      }))
      .filter((role) => role.name);
  }, [getRoleByName]);

  // Validation helpers
  const validateRoleName = useCallback(
    (name) => {
      if (!name || name.trim().length < 2) {
        return {
          valid: false,
          error: "Role name must be at least 2 characters",
        };
      }

      if (!/^[a-zA-Z0-9-_]+$/.test(name)) {
        return {
          valid: false,
          error:
            "Role name can only contain letters, numbers, hyphens, and underscores",
        };
      }

      if (getRoleByName(name.toLowerCase())) {
        return { valid: false, error: "A role with this name already exists" };
      }

      return { valid: true };
    },
    [getRoleByName]
  );

  return {
    // State
    roles,
    roleStats,
    loading,
    error,

    // Actions
    fetchRoles,
    fetchRoleStats,
    createRole,
    updateRole,
    deleteRole,
    resetRole,

    // Getters
    getRoleByName,
    getSystemRoles,
    getCustomRoles,
    getRoleColor,
    getRoleDisplayName,
    getRolePermissionCount,

    // Analysis
    compareRoles,
    getRoleHierarchy,

    // Validation
    validateRoleName,

    // Computed values
    totalRoles: roles.length,
    systemRoleCount: roles.filter((r) => !r.isCustom).length,
    customRoleCount: roles.filter((r) => r.isCustom).length,
    activeRoleCount: roles.filter((r) => r.isActive !== false).length,
  };
}

// Hook for managing role permissions specifically
export function useRolePermissions(roleName) {
  const [permissions, setPermissions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch permissions for a specific role
  const fetchPermissions = useCallback(async () => {
    if (!roleName) return;

    try {
      setLoading(true);
      setError(null);

      const { data } = await api.get(`/roles/${roleName}/permissions`);
      // Normalize API response: support both { permissions: {...} } and { ... } maps
      const normalized = data && typeof data === "object"
        ? (data.permissions || data)
        : {};
      setPermissions(normalized);
    } catch (err) {
      setError(err.message || "Failed to fetch role permissions");
      console.error("Error fetching role permissions:", err);
    } finally {
      setLoading(false);
    }
  }, [roleName]);

  // Update permissions for the role
  const updatePermissions = useCallback(
    async (permissionUpdates) => {
      try {
        const { data } = await api.put(`/roles/${roleName}`, {
          permissions: permissionUpdates,
        });
        setPermissions(data.permissions);
        return { success: true, data };
      } catch (err) {
        const errorMessage =
          err.response?.data?.message ||
          err.message ||
          "Failed to update permissions";
        return { success: false, error: errorMessage };
      }
    },
    [roleName]
  );

  // Get permission groups (by module)
  const getPermissionGroups = useCallback(() => {
    if (!permissions) return {};

    const groups = {};
    Object.keys(permissions).forEach((permission) => {
      const parts = permission.split("-");
      const module = parts[0];

      if (!groups[module]) {
        groups[module] = [];
      }

      groups[module].push({
        key: permission,
        value: permissions[permission],
        action: parts.slice(1).join("-"),
      });
    });

    return groups;
  }, [permissions]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  return {
    permissions,
    loading,
    error,
    fetchPermissions,
    updatePermissions,
    getPermissionGroups,

    // Computed values
    totalPermissions: permissions ? Object.keys(permissions).length : 0,
    grantedPermissions: permissions
      ? Object.values(permissions).filter((p) => p === true).length
      : 0,
    deniedPermissions: permissions
      ? Object.values(permissions).filter((p) => p === false).length
      : 0,
  };
}
