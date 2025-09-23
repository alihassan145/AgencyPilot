import React from "react";
import { usePermissions } from "../hooks/usePermissions";
import { useRoleContext } from "../context/RoleContext";

/**
 * PermissionIndicator component to show permission status
 * @param {Object} props
 * @param {string} props.permission - Permission to check
 * @param {string} props.size - Size variant ('sm', 'md', 'lg')
 * @param {boolean} props.showText - Whether to show text label
 * @param {string} props.className - Additional CSS classes
 */
const PermissionIndicator = ({
  permission,
  size = "md",
  showText = true,
  className = "",
}) => {
  const { hasPerm } = usePermissions();
  const hasPermission = hasPerm(permission);

  const sizeClasses = {
    sm: "w-3 h-3 text-xs",
    md: "w-4 h-4 text-sm",
    lg: "w-5 h-5 text-base",
  };

  const iconClass = sizeClasses[size] || sizeClasses.md;

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <div
        className={`flex items-center justify-center rounded-full ${
          hasPermission
            ? "bg-green-100 text-green-600"
            : "bg-red-100 text-red-600"
        }`}
      >
        {hasPermission ? (
          <svg className={iconClass} fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
        ) : (
          <svg className={iconClass} fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </div>
      {showText && (
        <span
          className={`font-medium ${
            hasPermission ? "text-green-600" : "text-red-600"
          }`}
        >
          {hasPermission ? "Allowed" : "Denied"}
        </span>
      )}
    </div>
  );
};

/**
 * RoleBadge component to display role information
 * @param {Object} props
 * @param {string} props.role - Role name
 * @param {string} props.size - Size variant ('sm', 'md', 'lg')
 * @param {boolean} props.showIcon - Whether to show role icon
 * @param {string} props.className - Additional CSS classes
 */
export const RoleBadge = ({
  role,
  size = "md",
  showIcon = true,
  className = "",
}) => {
  const { getRoleMetadata, getRoleColorClass } = useRoleContext();
  const roleData = getRoleMetadata(role);

  const sizeClasses = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-2 text-base",
  };

  const iconSizes = {
    sm: "w-3 h-3",
    md: "w-4 h-4",
    lg: "w-5 h-5",
  };

  const sizeClass = sizeClasses[size] || sizeClasses.md;
  const iconSize = iconSizes[size] || iconSizes.md;
  const bgColor = getRoleColorClass(role, "light");
  const textColor = getRoleColorClass(role, "text");

  return (
    <span
      className={`inline-flex items-center space-x-1 rounded-full font-medium ${bgColor} ${textColor} ${sizeClass} ${className}`}
    >
      {showIcon && (
        <div
          className={`${iconSize} rounded-full ${getRoleColorClass(
            role,
            "bg"
          )} flex items-center justify-center`}
        >
          <span className="text-white font-bold text-xs">
            {roleData.displayName?.charAt(0) || role?.charAt(0) || "?"}
          </span>
        </div>
      )}
      <span>{roleData.displayName || role}</span>
      {roleData.isCustom && (
        <span className="text-xs opacity-75">(Custom)</span>
      )}
    </span>
  );
};

/**
 * AccessLevelIndicator component to show access level
 * @param {Object} props
 * @param {string} props.resource - Resource name
 * @param {string} props.className - Additional CSS classes
 */
export const AccessLevelIndicator = ({ resource, className = "" }) => {
  const { getAccessLevel } = usePermissions();
  const level = getAccessLevel(resource);

  const levelConfig = {
    all: {
      label: "Full Access",
      color: "bg-green-100 text-green-800",
      icon: "🌐",
    },
    team: {
      label: "Team Access",
      color: "bg-blue-100 text-blue-800",
      icon: "👥",
    },
    self: {
      label: "Self Access",
      color: "bg-yellow-100 text-yellow-800",
      icon: "👤",
    },
    none: {
      label: "No Access",
      color: "bg-red-100 text-red-800",
      icon: "🚫",
    },
  };

  const config = levelConfig[level] || levelConfig.none;

  return (
    <span
      className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${config.color} ${className}`}
    >
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </span>
  );
};

/**
 * PermissionMatrix component for displaying permission grid
 * @param {Object} props
 * @param {Object} props.permissions - Permissions object
 * @param {string} props.className - Additional CSS classes
 */
export const PermissionMatrix = ({ permissions, className = "" }) => {
  if (!permissions || Object.keys(permissions).length === 0) {
    return (
      <div className={`text-center text-gray-500 py-4 ${className}`}>
        No permissions data available
      </div>
    );
  }

  const groupedPermissions = {};

  // Group permissions by module
  Object.keys(permissions).forEach((key) => {
    const parts = key.split("-");
    const module = parts[0];

    if (!groupedPermissions[module]) {
      groupedPermissions[module] = {};
    }

    groupedPermissions[module][key] = permissions[key];
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {Object.entries(groupedPermissions).map(([module, modulePerms]) => (
        <div key={module} className="border border-gray-200 rounded-lg p-4">
          <h4 className="font-semibold text-gray-900 mb-3 capitalize">
            {module.replace(/([A-Z])/g, " $1").trim()}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {Object.entries(modulePerms).map(([permission, hasAccess]) => (
              <div
                key={permission}
                className="flex items-center justify-between p-2 bg-gray-50 rounded"
              >
                <span className="text-sm text-gray-700">
                  {permission.replace(`${module}-`, "").replace(/-/g, " ")}
                </span>
                <PermissionIndicator
                  permission={permission}
                  size="sm"
                  showText={false}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default PermissionIndicator;
