import React, { useState, useEffect, useMemo } from "react";
import {
  FaCheck,
  FaTimes,
  FaEye,
  FaUsers,
  FaUser,
  FaGlobe,
  FaShieldAlt,
  FaSave,
  FaUndo,
  FaChartBar,
  FaExclamationTriangle,
} from "react-icons/fa";
import {
  MdDashboard,
  MdPeople,
  MdTask,
  MdCalendarToday,
  MdGroup,
  MdAccessTime,
  MdEventNote,
  MdAttachMoney,
  MdAssignment,
  MdNotifications,
} from "react-icons/md";
import { useRolePermissions } from "../hooks/useRoles";
import {
  ACCESS_LEVEL_COLORS,
  COMPONENT_STYLES,
  DESIGN_TOKENS,
  getAccessLevelColor,
  getAccessLevelColorClass,
} from "../styles/roleDesignSystem";
import { ScreenReaderOnly, AccessibleToggle } from "./AccessibilityComponents";

// Permission Matrix Component
export default function PermissionMatrix({
  roleName,
  canEdit = false,
  onUpdate,
  onMessage,
}) {
  const {
    permissions,
    loading,
    error,
    updatePermissions,
    getPermissionGroups,
  } = useRolePermissions(roleName);

  const [localPermissions, setLocalPermissions] = useState({});
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync local state with fetched permissions
  useEffect(() => {
    if (permissions) {
      setLocalPermissions(permissions);
      setHasChanges(false);
    }
  }, [permissions]);

  // Permission groups with metadata
  const permissionGroups = useMemo(() => {
    const groups = getPermissionGroups();
    // Build map of static modules by key for lookups
    const staticByKey = PERMISSION_MODULES.reduce((acc, m) => {
      acc[m.key] = m;
      return acc;
    }, {});

    // First, take static modules in defined order
    const ordered = PERMISSION_MODULES.map((m) => ({
      ...m,
      permissions: groups[m.key] || [],
    })).filter((m) => m.permissions.length > 0);

    // Then, add any dynamic modules returned from API that are not in static list
    const dynamicKeys = Object.keys(groups).filter((k) => !staticByKey[k]);
    const dynamicModules = dynamicKeys.map((k) => {
      const label = k
        .split(/[-_]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
      return {
        key: k,
        label,
        description: `${label} permissions`,
        icon: MdAssignment,
        colorClass: "bg-slate-600",
        permissions: groups[k] || [],
      };
    });

    return [...ordered, ...dynamicModules];
  }, [getPermissionGroups]);

  // Statistics
  const stats = useMemo(() => {
    const totalPerms = Object.keys(localPermissions).length;
    const grantedPerms = Object.values(localPermissions).filter(
      (p) => p === true
    ).length;
    const deniedPerms = totalPerms - grantedPerms;

    return {
      total: totalPerms,
      granted: grantedPerms,
      denied: deniedPerms,
      percentage:
        totalPerms > 0 ? Math.round((grantedPerms / totalPerms) * 100) : 0,
    };
  }, [localPermissions]);

  // Handle permission toggle
  const togglePermission = (permissionKey) => {
    if (!canEdit) return;

    setLocalPermissions((prev) => ({
      ...prev,
      [permissionKey]: !prev[permissionKey],
    }));
    setHasChanges(true);
  };

  // Handle bulk operations
  const setModulePermissions = (moduleKey, value) => {
    if (!canEdit) return;

    const moduleGroup = permissionGroups.find((g) => g.key === moduleKey);
    if (!moduleGroup) return;

    const updates = {};
    moduleGroup.permissions.forEach((perm) => {
      updates[perm.key] = value;
    });

    setLocalPermissions((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  };

  const setAccessLevelPermissions = (level, value) => {
    if (!canEdit) return;

    const updates = {};
    Object.keys(localPermissions).forEach((key) => {
      if (key.includes(`-${level}`)) {
        updates[key] = value;
      }
    });

    setLocalPermissions((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  };

  // Save changes
  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await updatePermissions(localPermissions);
      if (result.success) {
        setHasChanges(false);
        onMessage?.({
          type: "success",
          text: "Permissions updated successfully",
        });

        // Also update via parent if provided
        if (onUpdate) {
          await onUpdate(roleName, { permissions: localPermissions });
        }
      } else {
        onMessage?.({ type: "error", text: result.error });
      }
    } catch (err) {
      onMessage?.({ type: "error", text: "Failed to save permissions" });
    } finally {
      setSaving(false);
    }
  };

  // Reset changes
  const handleReset = () => {
    setLocalPermissions(permissions || {});
    setHasChanges(false);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <FaExclamationTriangle className="mx-auto text-4xl text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Error Loading Permissions
        </h3>
        <p className="text-gray-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Statistics */}
      <div
        className="bg-gradient-to-r from-slate-700 to-slate-800 text-white"
        style={{
          borderRadius: DESIGN_TOKENS.borderRadius.xl,
          padding: DESIGN_TOKENS.spacing["2xl"],
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center">
              <FaShieldAlt className="mr-3" />
              Permission Matrix
            </h3>
            <p className="text-slate-200 mt-2 text-sm">
              {canEdit
                ? "Configure access levels for this role"
                : "View access levels for this role"}
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold">{stats.percentage}%</div>
            <div className="text-sm text-slate-200 mt-1">
              {stats.granted} of {stats.total} permissions
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4 mt-6">
          <div
            className="bg-white/10 backdrop-blur-sm text-center"
            style={{
              borderRadius: DESIGN_TOKENS.borderRadius.lg,
              padding: DESIGN_TOKENS.spacing.lg,
            }}
          >
            <div className="text-xl font-bold">{stats.granted}</div>
            <div className="text-xs text-slate-200 mt-1">Granted</div>
          </div>
          <div
            className="bg-white/10 backdrop-blur-sm text-center"
            style={{
              borderRadius: DESIGN_TOKENS.borderRadius.lg,
              padding: DESIGN_TOKENS.spacing.lg,
            }}
          >
            <div className="text-xl font-bold">{stats.denied}</div>
            <div className="text-xs text-slate-200 mt-1">Denied</div>
          </div>
          <div
            className="bg-white/10 backdrop-blur-sm text-center"
            style={{
              borderRadius: DESIGN_TOKENS.borderRadius.lg,
              padding: DESIGN_TOKENS.spacing.lg,
            }}
          >
            <div className="text-xl font-bold">{permissionGroups.length}</div>
            <div className="text-xs text-slate-200 mt-1">Modules</div>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {canEdit && (
        <div
          className={`${COMPONENT_STYLES.card.base} bg-slate-50 border-slate-200`}
          style={{
            borderRadius: DESIGN_TOKENS.borderRadius.lg,
            padding: DESIGN_TOKENS.spacing.lg,
          }}
        >
          <h4 className="text-sm font-semibold text-slate-900 mb-4">
            Bulk Actions
          </h4>
          <div className="flex flex-wrap gap-3">
            <BulkActionButton
              onClick={() => setAccessLevelPermissions("all", true)}
              level="all"
              label="Grant All 'All' Permissions"
            />
            <BulkActionButton
              onClick={() => setAccessLevelPermissions("team", true)}
              level="team"
              label="Grant All 'Team' Permissions"
            />
            <BulkActionButton
              onClick={() => setAccessLevelPermissions("self", true)}
              level="self"
              label="Grant All 'Self' Permissions"
            />
            <button
              onClick={() =>
                setLocalPermissions(
                  Object.keys(localPermissions).reduce(
                    (acc, key) => ({ ...acc, [key]: false }),
                    {}
                  )
                )
              }
              className={`${COMPONENT_STYLES.badge.base} ${COMPONENT_STYLES.badge.sizes.md} bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200`}
              style={{
                transition: DESIGN_TOKENS.transitions.normal,
                borderRadius: DESIGN_TOKENS.borderRadius.full,
              }}
            >
              Deny All Permissions
            </button>
          </div>
        </div>
      )}

      {/* Permission Groups */}
      <div className="space-y-4">
        {permissionGroups.map((group, index) => (
          <PermissionGroup
            key={group.key}
            group={group}
            permissions={localPermissions}
            onToggle={togglePermission}
            onSetAll={(value) => setModulePermissions(group.key, value)}
            canEdit={canEdit}
            index={index + 1}
          />
        ))}
      </div>

      {/* Action Buttons */}
      {canEdit && (
        <div
          className="flex items-center justify-between pt-6 border-t border-gray-200"
          style={{ marginTop: DESIGN_TOKENS.spacing["2xl"] }}
        >
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            {hasChanges && (
              <>
                <FaExclamationTriangle className="text-amber-500" />
                <span className="font-medium">You have unsaved changes</span>
              </>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleReset}
              disabled={!hasChanges || saving}
              className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes.md} ${COMPONENT_STYLES.button.variants.secondary} disabled:opacity-50 disabled:cursor-not-allowed`}
              style={{
                borderRadius: DESIGN_TOKENS.borderRadius.lg,
                transition: DESIGN_TOKENS.transitions.normal,
              }}
            >
              <FaUndo className="mr-2" />
              Reset
            </button>
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes.md} bg-slate-700 hover:bg-slate-800 text-white border-transparent disabled:opacity-50 disabled:cursor-not-allowed shadow-sm`}
              style={{
                borderRadius: DESIGN_TOKENS.borderRadius.lg,
                transition: DESIGN_TOKENS.transitions.normal,
              }}
            >
              <FaSave className="mr-2" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Permission Group Component
function PermissionGroup({
  group,
  permissions,
  onToggle,
  onSetAll,
  canEdit,
  index,
}) {
  const groupPermissions = group.permissions || [];
  const grantedCount = groupPermissions.filter(
    (p) => permissions[p.key] === true
  ).length;
  const totalCount = groupPermissions.length;
  const isFullAccess = grantedCount === totalCount;
  const isPartialAccess = grantedCount > 0 && grantedCount < totalCount;

  const Icon = group.icon;
  const groupId = `permission-group-${index}`;
  const headingId = `${groupId}-heading`;

  return (
    <div
      className="bg-white border border-gray-200 rounded-lg shadow-sm"
      role="region"
      aria-labelledby={headingId}
    >
      {/* Group Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center ${group.colorClass}`}
              aria-hidden="true"
            >
              <Icon className="text-white text-lg" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span
                  className="text-sm font-medium text-gray-500"
                  aria-hidden="true"
                >
                  {index}.
                </span>
                <h4
                  id={headingId}
                  className="text-lg font-semibold text-gray-900"
                >
                  {group.label}
                  <ScreenReaderOnly>
                    permission group, {grantedCount} of {totalCount} permissions
                    granted
                  </ScreenReaderOnly>
                </h4>
              </div>
              <p className="text-sm text-gray-600">{group.description}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Permission Summary */}
            <div
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                isFullAccess
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : isPartialAccess
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "bg-slate-50 text-slate-700 border border-slate-200"
              }`}
              role="status"
              aria-label={`${grantedCount} of ${totalCount} permissions granted in ${group.label} group`}
            >
              {grantedCount}/{totalCount} permissions
            </div>

            {/* Bulk Actions */}
            {canEdit && (
              <div
                className="flex items-center space-x-1"
                role="group"
                aria-label="Bulk permission actions"
              >
                <button
                  onClick={() => onSetAll(true)}
                  className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                  aria-label={`Grant all permissions in ${group.label} group`}
                  title="Grant all permissions in this module"
                >
                  <FaCheck aria-hidden="true" />
                  <ScreenReaderOnly>Grant all</ScreenReaderOnly>
                </button>
                <button
                  onClick={() => onSetAll(false)}
                  className="p-2 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
                  aria-label={`Deny all permissions in ${group.label} group`}
                  title="Deny all permissions in this module"
                >
                  <FaTimes aria-hidden="true" />
                  <ScreenReaderOnly>Deny all</ScreenReaderOnly>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Permission Items */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {groupPermissions.map((permission) => (
            <PermissionItem
              key={permission.key}
              permission={permission}
              granted={permissions[permission.key] === true}
              onToggle={() => onToggle(permission.key)}
              canEdit={canEdit}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// Permission Item Component
function PermissionItem({ permission, granted, onToggle, canEdit }) {
  const accessLevel = getAccessLevel(permission.key);
  const action = getAction(permission.key);

  const baseStyles = `w-full text-left border ${
    canEdit ? "cursor-pointer" : "cursor-not-allowed opacity-75"
  }`;
  const grantedStyles = granted
    ? "bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100"
    : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50";

  const permissionLabel =
    permission.label || formatPermissionLabel(permission.key);

  return (
    <button
      type="button"
      onClick={canEdit ? onToggle : undefined}
      disabled={!canEdit}
      className={`${baseStyles} ${grantedStyles} focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2`}
      style={{
        padding: DESIGN_TOKENS.spacing.lg,
        borderRadius: DESIGN_TOKENS.borderRadius.lg,
        transition: DESIGN_TOKENS.transitions.normal,
      }}
      aria-label={`${permissionLabel} permission, currently ${
        granted ? "granted" : "denied"
      }${canEdit ? ", click to toggle" : ""}`}
      aria-pressed={canEdit ? granted : undefined}
      role={canEdit ? "switch" : "button"}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-sm font-medium">{permissionLabel}</span>
            {accessLevel && <AccessLevelBadge level={accessLevel} />}
          </div>
          {action && (
            <div className="text-xs text-slate-500">
              <ScreenReaderOnly>Action type: </ScreenReaderOnly>
              Action: {action}
            </div>
          )}
        </div>

        <div className="flex items-center space-x-3">
          <span
            className={`text-xs font-semibold ${
              granted ? "text-emerald-700" : "text-slate-500"
            }`}
            aria-hidden="true"
          >
            {granted ? "GRANTED" : "DENIED"}
          </span>
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
              granted
                ? "bg-emerald-500 text-white"
                : "bg-slate-300 text-slate-600"
            }`}
            aria-hidden="true"
          >
            {granted ? (
              <FaCheck className="text-xs" />
            ) : (
              <FaTimes className="text-xs" />
            )}
          </div>
        </div>
      </div>
      <ScreenReaderOnly>
        {granted ? "Permission granted" : "Permission denied"}
        {canEdit && ", press Enter or Space to toggle"}
      </ScreenReaderOnly>
    </button>
  );
}

// Bulk Action Button Component
function BulkActionButton({ onClick, level, label }) {
  const levelColor = getAccessLevelColor(level);

  return (
    <button
      onClick={onClick}
      className={`${COMPONENT_STYLES.badge.base} ${COMPONENT_STYLES.badge.sizes.md} border`}
      style={{
        backgroundColor: levelColor.light,
        color: levelColor.text,
        borderColor: levelColor.border,
        borderRadius: DESIGN_TOKENS.borderRadius.full,
        transition: DESIGN_TOKENS.transitions.normal,
      }}
      onMouseEnter={(e) => {
        e.target.style.backgroundColor = levelColor.medium;
      }}
      onMouseLeave={(e) => {
        e.target.style.backgroundColor = levelColor.light;
      }}
    >
      {label}
    </button>
  );
}

// Access Level Badge Component
function AccessLevelBadge({ level }) {
  const config = {
    all: {
      icon: FaGlobe,
      label: "All",
    },
    team: {
      icon: FaUsers,
      label: "Team",
    },
    self: {
      icon: FaUser,
      label: "Self",
    },
  };

  const { icon: Icon, label } = config[level] || config.self;
  const levelColor = getAccessLevelColor(level);

  return (
    <span
      className={`${COMPONENT_STYLES.badge.base} ${COMPONENT_STYLES.badge.sizes.sm} border`}
      style={{
        backgroundColor: levelColor.light,
        color: levelColor.text,
        borderColor: levelColor.border,
        borderRadius: DESIGN_TOKENS.borderRadius.full,
      }}
    >
      <Icon className="mr-1 text-xs" />
      {label}
    </span>
  );
}

// Helper Functions
function getAccessLevel(permissionKey) {
  if (permissionKey.includes("-view-all")) return "all";
  if (permissionKey.includes("-view-team")) return "team";
  if (permissionKey.includes("-view-self")) return "self";
  return null;
}

function getAction(permissionKey) {
  const parts = permissionKey.split("-");
  if (parts.length < 2) return null;

  const action = parts[parts.length - 1];
  const actionMap = {
    add: "Create",
    edit: "Update",
    delete: "Delete",
    export: "Export",
    approve: "Approve",
    view: "View",
    followup: "Follow Up",
  };

  return actionMap[action] || action;
}

function formatPermissionLabel(key) {
  return key
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Permission Module Definitions
const PERMISSION_MODULES = [
  {
    key: "dashboard",
    label: "Dashboard",
    description: "Main dashboard access and overview",
    icon: MdDashboard,
    colorClass: "bg-slate-600",
  },
  {
    key: "clients",
    label: "Clients",
    description: "Client management and administration",
    icon: MdPeople,
    colorClass: "bg-blue-600",
  },
  {
    key: "leads",
    label: "Leads",
    description: "Lead generation and conversion management",
    icon: MdPeople,
    colorClass: "bg-indigo-600",
  },
  {
    key: "tasks",
    label: "Projects & Tasks",
    description: "Project and task management system",
    icon: MdTask,
    colorClass: "bg-emerald-600",
  },
  {
    key: "calendar",
    label: "Calendar",
    description: "Calendar and event management",
    icon: MdCalendarToday,
    colorClass: "bg-orange-600",
  },
  {
    key: "team",
    label: "Team",
    description: "Team management and organization",
    icon: MdGroup,
    colorClass: "bg-teal-600",
  },
  {
    key: "attendance",
    label: "Attendance",
    description: "Attendance tracking and management",
    icon: MdAccessTime,
    colorClass: "bg-cyan-600",
  },
  {
    key: "leaves",
    label: "Leaves",
    description: "Leave requests and approvals",
    icon: MdEventNote,
    colorClass: "bg-green-600",
  },
  {
    key: "payroll",
    label: "Payroll",
    description: "Payroll configuration and calculations",
    icon: MdAttachMoney,
    colorClass: "bg-amber-600",
  },
  {
    key: "reports",
    label: "Reports",
    description: "Work reports and analytics",
    icon: MdAssignment,
    colorClass: "bg-purple-600",
  },
  {
    key: "notifications",
    label: "Notifications",
    description: "System notifications and alerts",
    icon: MdNotifications,
    colorClass: "bg-rose-600",
  },
];
