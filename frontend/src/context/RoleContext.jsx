import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext";
import api from "../api/client";

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const { user } = useAuth();
  const [roles, setRoles] = useState([]);
  const [roleStats, setRoleStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch roles (admin only)
  const fetchRoles = async () => {
    if (user?.role !== "admin") return;

    try {
      setLoading(true);
      setError(null);

      const [rolesResponse, statsResponse] = await Promise.all([
        api.get("/roles"),
        api.get("/roles/stats"),
      ]);

      setRoles(rolesResponse.data || []);
      setRoleStats(statsResponse.data);
    } catch (err) {
      setError(err.message || "Failed to fetch roles");
      console.error("Error fetching roles:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load roles when user becomes admin
  useEffect(() => {
    if (user?.role === "admin") {
      fetchRoles();
    } else {
      setRoles([]);
      setRoleStats(null);
    }
  }, [user?.role]);

  // Role management actions
  const createRole = async (roleData) => {
    try {
      const { data } = await api.post("/roles", roleData);
      setRoles((prev) => [...prev, data]);
      await fetchRoles(); // Refresh to get updated stats
      return { success: true, data };
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || err.message || "Failed to create role";
      return { success: false, error: errorMessage };
    }
  };

  const updateRole = async (roleName, updates) => {
    try {
      const { data } = await api.put(`/roles/${roleName}`, updates);
      setRoles((prev) =>
        prev.map((role) =>
          role.name === roleName ? { ...role, ...data } : role
        )
      );
      return { success: true, data };
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || err.message || "Failed to update role";
      return { success: false, error: errorMessage };
    }
  };

  const deleteRole = async (roleName) => {
    try {
      await api.delete(`/roles/${roleName}`);
      setRoles((prev) => prev.filter((role) => role.name !== roleName));
      await fetchRoles(); // Refresh to get updated stats
      return { success: true };
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || err.message || "Failed to delete role";
      return { success: false, error: errorMessage };
    }
  };

  const resetRole = async (roleName) => {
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
  };

  // Helper functions
  const getRoleByName = (roleName) => {
    return roles.find((role) => role.name === roleName);
  };

  const getRoleColor = (roleName) => {
    const role = getRoleByName(roleName);
    return role?.color || "blue";
  };

  const getRoleDisplayName = (roleName) => {
    const role = getRoleByName(roleName);
    return (
      role?.displayName || roleName.charAt(0).toUpperCase() + roleName.slice(1)
    );
  };

  const getSystemRoles = () => {
    return roles.filter((role) => !role.isCustom);
  };

  const getCustomRoles = () => {
    return roles.filter((role) => role.isCustom);
  };

  // Color mapping for consistent UI
  const roleColorMap = {
    admin: "red",
    manager: "orange",
    employee: "blue",
    client: "green",
  };

  const getStandardRoleColor = (roleName) => {
    return roleColorMap[roleName] || getRoleColor(roleName);
  };

  // Memoized values
  const value = useMemo(
    () => ({
      // State
      roles,
      roleStats,
      loading,
      error,

      // Actions
      fetchRoles,
      createRole,
      updateRole,
      deleteRole,
      resetRole,

      // Helpers
      getRoleByName,
      getRoleColor,
      getRoleDisplayName,
      getSystemRoles,
      getCustomRoles,
      getStandardRoleColor,

      // Computed values
      totalRoles: roles.length,
      systemRoleCount: roles.filter((r) => !r.isCustom).length,
      customRoleCount: roles.filter((r) => r.isCustom).length,
      activeRoleCount: roles.filter((r) => r.isActive !== false).length,

      // Role metadata
      roleColorMap,
      isAdmin: user?.role === "admin",
      canManageRoles: user?.role === "admin",
    }),
    [roles, roleStats, loading, error, user?.role]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRoleContext() {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error("useRoleContext must be used within a RoleProvider");
  }
  return context;
}

// Convenience hook that combines role context with additional utilities
export function useRoleManagement() {
  const roleContext = useRoleContext();
  const { user } = useAuth();

  // Permission checking for role management
  const canCreateRoles = user?.role === "admin";
  const canEditRoles = user?.role === "admin";
  const canDeleteRoles = user?.role === "admin";
  const canViewRoles = ["admin", "manager"].includes(user?.role);

  // Role validation
  const validateRoleName = (name) => {
    if (!name || name.trim().length < 2) {
      return { valid: false, error: "Role name must be at least 2 characters" };
    }

    if (!/^[a-zA-Z0-9-_]+$/.test(name)) {
      return {
        valid: false,
        error:
          "Role name can only contain letters, numbers, hyphens, and underscores",
      };
    }

    if (roleContext.getRoleByName(name.toLowerCase())) {
      return { valid: false, error: "A role with this name already exists" };
    }

    return { valid: true };
  };

  // Role hierarchy
  const getRoleHierarchy = () => {
    const hierarchy = ["admin", "manager", "employee", "client"];
    return hierarchy
      .map((roleName, index) => ({
        name: roleName,
        level: index,
        ...roleContext.getRoleByName(roleName),
      }))
      .filter((role) => role.name);
  };

  // Role comparison
  const compareRoles = (role1Name, role2Name) => {
    const role1 = roleContext.getRoleByName(role1Name);
    const role2 = roleContext.getRoleByName(role2Name);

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
  };

  return {
    ...roleContext,

    // Permissions
    canCreateRoles,
    canEditRoles,
    canDeleteRoles,
    canViewRoles,

    // Utilities
    validateRoleName,
    getRoleHierarchy,
    compareRoles,
  };
}
