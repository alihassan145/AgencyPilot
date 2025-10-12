import React, { useState, useEffect, useMemo } from "react";
import {
  FaPlus,
  FaEdit,
  FaTrash,
  FaUsers,
  FaShieldAlt,
  FaCog,
  FaEye,
  FaLock,
  FaUnlock,
  FaChartBar,
  FaExclamationTriangle,
  FaTimes,
  FaCheck,
  FaSave,
  FaUndo,
} from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import { usePermissions } from "../../hooks/usePermissions";
import { useRoles } from "../../hooks/useRoles";
import PermissionMatrix from "../../components/PermissionMatrix";
import { getRoleColor, DESIGN_TOKENS } from "../../styles/roleDesignSystem";

export default function RoleManagement() {
  const { user } = useAuth();
  const { hasPerm } = usePermissions();

  const {
    roles,
    roleStats,
    loading,
    error,
    createRole,
    updateRole,
    deleteRole,
    resetRole,
    fetchRoles,
    getRoleByName,
    getRoleColor,
    getRoleDisplayName,
    validateRoleName,
  } = useRoles();

  // State management
  const [selectedRole, setSelectedRole] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPermissionMatrix, setShowPermissionMatrix] = useState(false);
  const [message, setMessage] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Permission checks
  const canManageRoles =
    hasPerm("settings-manage-roles") || user?.role === "admin";
  const canViewRoles =
    hasPerm("settings-view") || ["admin", "manager"].includes(user?.role);

  // Access control
  if (!canViewRoles) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="bg-white border border-gray-200 rounded-xl shadow p-8 text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Access Denied
          </h2>
          <p className="text-gray-600">
            You do not have permission to view role management. Please contact
            your administrator.
          </p>
        </div>
      </div>
    );
  }

  // Auto-dismiss messages
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  // Role statistics calculations
  const stats = useMemo(() => {
    if (!roles.length) return null;

    const systemRoles = roles.filter((r) => !r.isCustom);
    const customRoles = roles.filter((r) => r.isCustom);
    const activeRoles = roles.filter((r) => r.isActive !== false);
    const totalUsers = roles.reduce(
      (sum, role) => sum + (role.userCount || 0),
      0
    );

    return {
      total: roles.length,
      system: systemRoles.length,
      custom: customRoles.length,
      active: activeRoles.length,
      totalUsers,
      avgPermissions:
        roles.length > 0
          ? Math.round(
              roles.reduce(
                (sum, role) => sum + (role.permissionCount || 0),
                0
              ) / roles.length
            )
          : 0,
    };
  }, [roles]);

  // Handle role actions
  const handleCreateRole = () => {
    if (!canManageRoles) return;
    setShowCreateModal(true);
  };

  const handleEditRole = (role) => {
    if (!canManageRoles) return;
    setSelectedRole(role);
    setShowEditModal(true);
  };

  const handleDeleteRole = (role) => {
    if (!canManageRoles || !role.isCustom) return;
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const handleViewPermissions = (role) => {
    setSelectedRole(role);
    setShowPermissionMatrix(true);
  };

  const handleResetRole = async (role) => {
    if (!canManageRoles) return;

    setActionLoading(true);
    try {
      const result = await resetRole(role.name);
      if (result.success) {
        setMessage({
          type: "success",
          text: `Role "${role.displayName}" has been reset to defaults`,
        });
      } else {
        setMessage({ type: "error", text: result.error });
      }
    } catch (err) {
      setMessage({ type: "error", text: "Failed to reset role" });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-indigo-100 rounded w-1/4 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-indigo-100 rounded-lg"></div>
              ))}
            </div>
            <div className="h-96 bg-indigo-100 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  // Debug logging
  console.log("RoleManagement render:", {
    loading,
    error,
    rolesLength: roles?.length,
    canViewRoles,
    canManageRoles,
    user: user?.role,
  });

  return (
    <div className="max-w-7xl mx-auto p-8 lg:px-8">
      <div className="space-y-6 sm:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Role Management
          </h1>
          <p className="text-gray-600 mt-1 text-base sm:text-lg">
            Manage user roles and permissions across the system
          </p>
        </div>
        {canManageRoles && (
          <button
            onClick={handleCreateRole}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm transition-colors"
          >
            <FaPlus className="mr-2" />
            Create Role
          </button>
        )}
      </div>

      {/* Message Display */}
      {message && (
        <div
          className={`p-4 rounded-lg border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium">{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              className="text-current opacity-70 hover:opacity-100 p-1 rounded transition-opacity"
            >
              <FaTimes />
            </button>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <StatCard
            title="Total Roles"
            value={stats.total}
            icon={FaShieldAlt}
            color="blue"
            subtitle={`${stats.active} active`}
          />
          <StatCard
            title="System Roles"
            value={stats.system}
            icon={FaLock}
            color="gray"
            subtitle="Protected roles"
          />
          <StatCard
            title="Custom Roles"
            value={stats.custom}
            icon={FaCog}
            color="purple"
            subtitle="User-defined"
          />
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={FaUsers}
            color="green"
            subtitle={`Avg ${stats.avgPermissions} perms`}
          />
        </div>
      )}

      {/* Role Analytics */}
      {roleStats && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FaChartBar className="mr-2 text-indigo-600" />
            Role Usage Analytics
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">
                {roleStats.mostUsedRole?.userCount || 0}
              </div>
              <div className="text-sm text-gray-600">
                Most Used: {roleStats.mostUsedRole?.displayName || "N/A"}
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {roleStats.totalPermissions || 0}
              </div>
              <div className="text-sm text-gray-600">Total Permissions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {Math.round(roleStats.avgPermissionUsage || 0)}%
              </div>
              <div className="text-sm text-gray-600">Avg Permission Usage</div>
            </div>
          </div>
        </div>
      )}

      {/* Roles List */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">All Roles</h3>
        </div>

        {error ? (
          <div className="p-6 text-center">
            <div className="text-amber-600 mb-2">
              <FaExclamationTriangle className="mx-auto text-2xl mb-2" />
              Error loading roles
            </div>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={fetchRoles}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
            >
              Retry
            </button>
          </div>
        ) : roles.length === 0 ? (
          <div className="p-6 text-center">
            <FaShieldAlt className="mx-auto text-4xl text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No roles found
            </h3>
            <p className="text-gray-600">
              Get started by creating your first custom role.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {roles.map((role) => (
              <RoleListItem
                key={role.name}
                role={role}
                canManage={canManageRoles}
                onEdit={() => handleEditRole(role)}
                onDelete={() => handleDeleteRole(role)}
                onViewPermissions={() => handleViewPermissions(role)}
                onReset={() => handleResetRole(role)}
                loading={actionLoading}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateRoleModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={createRole}
        validateName={validateRoleName}
        onMessage={setMessage}
      />

      <EditRoleModal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        role={selectedRole}
        onUpdate={updateRole}
        onMessage={setMessage}
      />

      <DeleteRoleModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        role={selectedRole}
        onDelete={deleteRole}
        onMessage={setMessage}
      />

      <PermissionMatrixModal
        open={showPermissionMatrix}
        onClose={() => setShowPermissionMatrix(false)}
        role={selectedRole}
        canEdit={canManageRoles}
        onUpdate={updateRole}
        onMessage={setMessage}
      />
      </div>
    </div>
  );
}

// Statistics Card Component
function StatCard({ title, value, icon: Icon, color, subtitle }) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-200",
    gray: "bg-gray-50 text-gray-600 border-gray-200",
    purple: "bg-purple-50 text-purple-600 border-purple-200",
    green: "bg-emerald-50 text-emerald-600 border-emerald-200",
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-600 truncate">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && (
            <p className="text-xs text-gray-500 mt-1 truncate">{subtitle}</p>
          )}
        </div>
        <div
          className={`p-3 rounded-lg border flex-shrink-0 ${colorClasses[color]}`}
        >
          <Icon className="text-xl" />
        </div>
      </div>
    </div>
  );
}

// Role List Item Component
function RoleListItem({
  role,
  canManage,
  onEdit,
  onDelete,
  onViewPermissions,
  onReset,
  loading,
}) {
  const isSystemRole = !role.isCustom;
  const isProtectedRole = ["admin"].includes(role.name);
  const roleColor = getRoleColor(role.name);

  return (
    <div className="p-6 hover:bg-gray-50 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {/* Role Badge */}
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg`}
            style={{ backgroundColor: roleColor?.primary || "#6b7280" }}
          >
            {(role.displayName || role.name).charAt(0).toUpperCase()}
          </div>

          {/* Role Info */}
          <div>
            <div className="flex items-center space-x-2">
              <h4 className="text-lg font-semibold text-gray-900">
                {role.displayName || role.name}
              </h4>
              {isSystemRole && (
                <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                  System
                </span>
              )}
              {isProtectedRole && (
                <span className="px-2 py-1 text-xs font-medium bg-amber-100 text-amber-700 rounded-full flex items-center">
                  <FaLock className="mr-1" />
                  Protected
                </span>
              )}
              {role.isActive === false && (
                <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 rounded-full">
                  Inactive
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {role.description || "No description provided"}
            </p>
            <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
              <span>{role.userCount || 0} users</span>
              <span>{role.permissionCount || 0} permissions</span>
              {role.createdAt && (
                <span>
                  Created {new Date(role.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onViewPermissions}
            className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
            title="View Permissions"
          >
            <FaEye />
          </button>

          {canManage && (
            <>
              <button
                onClick={onEdit}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Edit Role"
              >
                <FaEdit />
              </button>

              {!isProtectedRole && (
                <button
                  onClick={onReset}
                  disabled={loading}
                  className="p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Reset to Defaults"
                >
                  <FaUndo />
                </button>
              )}

              {role.isCustom && (
                <button
                  onClick={onDelete}
                  className="p-2 text-gray-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Delete Role"
                >
                  <FaTrash />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Create Role Modal Component
function CreateRoleModal({ open, onClose, onCreate, validateName, onMessage }) {
  const [formData, setFormData] = useState({
    name: "",
    displayName: "",
    description: "",
    color: "blue",
  });
  const [loading, setLoading] = useState(false);
  const [nameError, setNameError] = useState("");

  const colors = [
    { value: "blue", label: "Blue", class: "bg-blue-600" },
    { value: "green", label: "Green", class: "bg-emerald-600" },
    { value: "purple", label: "Purple", class: "bg-purple-600" },
    { value: "orange", label: "Orange", class: "bg-orange-600" },
    { value: "red", label: "Rose", class: "bg-rose-600" },
    { value: "gray", label: "Slate", class: "bg-indigo-600" },
  ];

  const handleNameChange = (e) => {
    const name = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, "");
    setFormData((prev) => ({ ...prev, name }));

    if (name) {
      const validation = validateName(name);
      setNameError(validation.valid ? "" : validation.error);
    } else {
      setNameError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validation = validateName(formData.name);
    if (!validation.valid) {
      setNameError(validation.error);
      return;
    }

    setLoading(true);
    try {
      const result = await onCreate({
        ...formData,
        displayName: formData.displayName || formData.name,
      });

      if (result.success) {
        onMessage({
          type: "success",
          text: `Role "${
            formData.displayName || formData.name
          }" created successfully`,
        });
        onClose();
        setFormData({
          name: "",
          displayName: "",
          description: "",
          color: "blue",
        });
        setNameError("");
      } else {
        onMessage({ type: "error", text: result.error });
      }
    } catch (err) {
      onMessage({ type: "error", text: "Failed to create role" });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        ></div>

        <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Create New Role
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <FaTimes />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={handleNameChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                  nameError ? "border-red-300" : "border-gray-300"
                }`}
                placeholder="e.g., project-manager"
                required
              />
              {nameError && (
                <p className="mt-1 text-sm text-amber-600">{nameError}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Only lowercase letters, numbers, hyphens, and underscores
                allowed
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    displayName: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Project Manager"
              />
              <p className="mt-1 text-xs text-gray-500">
                Friendly name shown in the UI (defaults to role name)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                rows="3"
                placeholder="Brief description of this role's purpose..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Color Theme
              </label>
              <div className="grid grid-cols-3 gap-2">
                {colors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, color: color.value }))
                    }
                    className={`flex items-center space-x-2 p-2 rounded-lg border transition-colors ${
                      formData.color === color.value
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full ${color.class}`}
                    ></div>
                    <span className="text-sm">{color.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !formData.name || nameError}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Creating..." : "Create Role"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Edit Role Modal Component
function EditRoleModal({ open, onClose, role, onUpdate, onMessage }) {
  const [formData, setFormData] = useState({
    displayName: "",
    description: "",
    color: "blue",
    isActive: true,
  });
  const [loading, setLoading] = useState(false);

  const colors = [
    { value: "blue", label: "Blue", class: "bg-blue-600" },
    { value: "green", label: "Green", class: "bg-emerald-600" },
    { value: "purple", label: "Purple", class: "bg-purple-600" },
    { value: "orange", label: "Orange", class: "bg-orange-600" },
    { value: "red", label: "Rose", class: "bg-rose-600" },
    { value: "gray", label: "Slate", class: "bg-indigo-600" },
  ];

  useEffect(() => {
    if (role) {
      setFormData({
        displayName: role.displayName || role.name,
        description: role.description || "",
        color: role.color || "blue",
        isActive: role.isActive !== false,
      });
    }
  }, [role]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) {
      const prevOverflow = document.body.style.overflow;
      const prevPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
      return () => {
        document.body.style.overflow = prevOverflow;
        document.body.style.paddingRight = prevPaddingRight;
      };
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    try {
      const result = await onUpdate(role.name, formData);

      if (result.success) {
        onMessage({
          type: "success",
          text: `Role "${formData.displayName}" updated successfully`,
        });
        onClose();
      } else {
        onMessage({ type: "error", text: result.error });
      }
    } catch (err) {
      onMessage({ type: "error", text: "Failed to update role" });
    } finally {
      setLoading(false);
    }
  };

  if (!open || !role) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden overscroll-contain bg-black bg-opacity-50"
      onClick={onClose}
    >
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div
          className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-white">
            <h3 className="text-lg font-semibold text-slate-900">Edit Role</h3>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FaTimes />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Role Name
              </label>
              <input
                type="text"
                value={role.name}
                disabled
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-indigo-50 text-slate-500"
              />
              <p className="mt-1 text-xs text-slate-500">
                Role name cannot be changed after creation
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Display Name *
              </label>
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    displayName: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Project Manager"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                rows="3"
                placeholder="Brief description of this role's purpose..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Color Theme
              </label>
              <div className="grid grid-cols-3 gap-2">
                {colors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, color: color.value }))
                    }
                    className={`flex items-center space-x-2 p-2 rounded-lg border transition-colors ${
                      formData.color === color.value
                        ? "border-indigo-500 bg-indigo-50"
                        : "border-slate-200 hover:bg-indigo-50"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full ${color.class}`}
                    ></div>
                    <span className="text-sm">{color.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {role.isCustom && (
              <div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Active Role
                  </span>
                </label>
                <p className="mt-1 text-xs text-slate-500">
                  Inactive roles cannot be assigned to new users
                </p>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !formData.displayName}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Updating..." : "Update Role"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Delete Role Modal Component
function DeleteRoleModal({ open, onClose, role, onDelete, onMessage }) {
  const [loading, setLoading] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  // Lock body scroll when modal is open
  useEffect(() => {
    if (open) {
      const prevOverflow = document.body.style.overflow;
      const prevPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
      return () => {
        document.body.style.overflow = prevOverflow;
        document.body.style.paddingRight = prevPaddingRight;
      };
    }
  }, [open]);

  const handleDelete = async () => {
    if (confirmText !== role?.name) return;

    setLoading(true);
    try {
      const result = await onDelete(role.name);

      if (result.success) {
        onMessage({
          type: "success",
          text: `Role "${role.displayName || role.name}" deleted successfully`,
        });
        onClose();
        setConfirmText("");
      } else {
        onMessage({ type: "error", text: result.error });
      }
    } catch (err) {
      onMessage({ type: "error", text: "Failed to delete role" });
    } finally {
      setLoading(false);
    }
  };

  if (!open || !role) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden overscroll-contain bg-black bg-opacity-50"
      onClick={onClose}
    >
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div
          className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-white">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center">
              <FaExclamationTriangle className="text-amber-500 mr-2" />
              Delete Role
            </h3>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              <FaTimes />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            <p className="text-slate-600 mb-4">
              You are about to delete the role{" "}
              <strong>"{role.displayName || role.name}"</strong>. This action
              cannot be undone.
            </p>

            {role.userCount > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <div className="flex items-center">
                  <FaExclamationTriangle className="text-yellow-500 mr-2" />
                  <span className="text-sm font-medium text-yellow-800">
                    Warning: {role.userCount} user
                    {role.userCount !== 1 ? "s" : ""} currently assigned
                  </span>
                </div>
                <p className="text-sm text-yellow-700 mt-1">
                  These users will be automatically reassigned to the "employee"
                  role.
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Type the role name <strong>{role.name}</strong> to confirm:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                placeholder={role.name}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end space-x-3 p-6 border-t border-slate-200 bg-white">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={loading || confirmText !== role.name}
              className="px-4 py-2 text-sm font-medium text-white bg-rose-600 border border-transparent rounded-lg hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Deleting..." : "Delete Role"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Permission Matrix Modal Component
function PermissionMatrixModal({
  open,
  onClose,
  role,
  canEdit,
  onUpdate,
  onMessage,
}) {
  // Prevent background (page) scroll while the modal is open
  useEffect(() => {
    if (open) {
      const prevOverflow = document.body.style.overflow;
      const prevPaddingRight = document.body.style.paddingRight;
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
      return () => {
        document.body.style.overflow = prevOverflow;
        document.body.style.paddingRight = prevPaddingRight;
      };
    }
  }, [open]);

  if (!open || !role) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden overscroll-contain bg-black bg-opacity-50">
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div className="w-full max-w-6xl bg-white rounded-xl shadow-2xl max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-slate-200 bg-white">
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Permission Matrix - {role.displayName || role.name}
              </h3>
              <p className="text-slate-600 mt-1">
                {canEdit
                  ? "View and modify permissions for this role"
                  : "View permissions for this role"}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-indigo-100 rounded-lg transition-colors"
            >
              <FaTimes className="text-xl" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <PermissionMatrix
              roleName={role.name}
              canEdit={canEdit}
              onUpdate={onUpdate}
              onMessage={onMessage}
            />
          </div>

          {/* Footer */}
          <div className="flex justify-end p-6 border-t border-slate-200 bg-white">
            <button
              onClick={onClose}
              className="px-6 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
