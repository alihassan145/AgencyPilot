import React from "react";
import {
  FaGlobe,
  FaUsers,
  FaUser,
  FaCheck,
  FaTimes,
  FaShieldAlt,
  FaLock,
  FaUnlock,
  FaEye,
  FaEdit,
  FaTrash,
  FaPlus,
  FaDownload,
  FaCrown,
  FaExclamationTriangle,
  FaInfoCircle,
} from "react-icons/fa";
import {
  getAccessLevelColor,
  getRoleColor,
  COMPONENT_STYLES,
  DESIGN_TOKENS,
} from "../styles/roleDesignSystem";

// Permission Level Indicator
export function PermissionLevelIndicator({
  level,
  size = "md",
  showLabel = true,
}) {
  const config = {
    all: {
      icon: FaGlobe,
      label: "Organization",
      description: "Access to all data across the organization",
    },
    team: {
      icon: FaUsers,
      label: "Team",
      description: "Access to team/department data only",
    },
    self: {
      icon: FaUser,
      label: "Personal",
      description: "Access to personal data only",
    },
    none: {
      icon: FaTimes,
      label: "No Access",
      description: "No access to this resource",
    },
  };

  const { icon: Icon, label, description } = config[level] || config.none;
  const levelColor = getAccessLevelColor(level);

  const sizeClasses = {
    sm: "w-4 h-4 text-xs",
    md: "w-5 h-5 text-sm",
    lg: "w-6 h-6 text-base",
  };

  return (
    <div className="flex items-center space-x-2" title={description}>
      <div
        className={`${sizeClasses[size]} rounded-full flex items-center justify-center text-white`}
        style={{ backgroundColor: levelColor.primary }}
      >
        <Icon className="text-xs" />
      </div>
      {showLabel && (
        <span
          className="font-medium"
          style={{
            color: levelColor.text,
            fontSize: size === "sm" ? "0.75rem" : "0.875rem",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

// Permission Status Badge
export function PermissionStatusBadge({
  granted,
  size = "md",
  showIcon = true,
}) {
  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-0.5 text-xs",
    lg: "px-3 py-1 text-sm",
  };

  const statusConfig = granted
    ? {
        color: "bg-emerald-100 text-emerald-800 border-emerald-200",
        icon: FaCheck,
        label: "GRANTED",
      }
    : {
        color: "bg-red-100 text-red-800 border-red-200",
        icon: FaTimes,
        label: "DENIED",
      };

  return (
    <span
      className={`${COMPONENT_STYLES.badge.base} ${sizeClasses[size]} ${statusConfig.color} border font-semibold`}
      style={{ borderRadius: DESIGN_TOKENS.borderRadius.full }}
    >
      {showIcon && <statusConfig.icon className="mr-1" />}
      {statusConfig.label}
    </span>
  );
}

// Action Permission Indicator
export function ActionPermissionIndicator({ action, granted, size = "md" }) {
  const actionConfig = {
    view: { icon: FaEye, label: "View", color: "blue" },
    add: { icon: FaPlus, label: "Create", color: "green" },
    edit: { icon: FaEdit, label: "Edit", color: "amber" },
    delete: { icon: FaTrash, label: "Delete", color: "red" },
    export: { icon: FaDownload, label: "Export", color: "purple" },
  };

  const config = actionConfig[action] || actionConfig.view;
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  return (
    <div
      className={`${sizeClasses[size]} rounded-lg flex items-center justify-center transition-all duration-200`}
      style={{
        backgroundColor: granted
          ? `var(--${config.color}-100)`
          : "rgb(243 244 246)",
        color: granted ? `var(--${config.color}-700)` : "rgb(107 114 128)",
        opacity: granted ? 1 : 0.5,
      }}
      title={`${config.label} - ${granted ? "Allowed" : "Denied"}`}
    >
      <config.icon className="text-xs" />
    </div>
  );
}

// Role Type Badge
export function RoleTypeBadge({ role, size = "md" }) {
  if (!role) return null;

  const isSystemRole = !role.isCustom;
  const isProtectedRole = ["admin"].includes(role.name);

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-0.5 text-xs",
    lg: "px-3 py-1 text-sm",
  };

  if (isProtectedRole) {
    return (
      <span
        className={`${COMPONENT_STYLES.badge.base} ${sizeClasses[size]} bg-red-100 text-red-700 border border-red-200`}
        style={{ borderRadius: DESIGN_TOKENS.borderRadius.full }}
      >
        <FaCrown className="mr-1" />
        Protected
      </span>
    );
  }

  if (isSystemRole) {
    return (
      <span
        className={`${COMPONENT_STYLES.badge.base} ${sizeClasses[size]} bg-gray-100 text-gray-700 border border-gray-200`}
        style={{ borderRadius: DESIGN_TOKENS.borderRadius.full }}
      >
        <FaShieldAlt className="mr-1" />
        System
      </span>
    );
  }

  return (
    <span
      className={`${COMPONENT_STYLES.badge.base} ${sizeClasses[size]} bg-blue-100 text-blue-700 border border-blue-200`}
      style={{ borderRadius: DESIGN_TOKENS.borderRadius.full }}
    >
      <FaUser className="mr-1" />
      Custom
    </span>
  );
}

// Role Color Indicator
export function RoleColorIndicator({
  roleName,
  size = "md",
  showName = false,
}) {
  const roleColor = getRoleColor(roleName);

  const sizeClasses = {
    sm: "w-6 h-6 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-10 h-10 text-base",
    xl: "w-12 h-12 text-lg",
  };

  return (
    <div className="flex items-center space-x-2">
      <div
        className={`${sizeClasses[size]} rounded-full flex items-center justify-center text-white font-bold shadow-sm`}
        style={{ backgroundColor: roleColor.primary }}
      >
        {roleName?.charAt(0).toUpperCase() || "?"}
      </div>
      {showName && (
        <span className="font-medium text-gray-900 capitalize">{roleName}</span>
      )}
    </div>
  );
}

// Permission Coverage Indicator
export function PermissionCoverageIndicator({ percentage, size = "md" }) {
  const getColor = (pct) => {
    if (pct >= 75) return "emerald";
    if (pct >= 50) return "amber";
    if (pct >= 25) return "orange";
    return "red";
  };

  const color = getColor(percentage);
  const colorConfig = {
    emerald: {
      bg: "bg-emerald-500",
      text: "text-emerald-700",
      light: "bg-emerald-100",
    },
    amber: {
      bg: "bg-amber-500",
      text: "text-amber-700",
      light: "bg-amber-100",
    },
    orange: {
      bg: "bg-orange-500",
      text: "text-orange-700",
      light: "bg-orange-100",
    },
    red: { bg: "bg-red-500", text: "text-red-700", light: "bg-red-100" },
  };

  const sizeClasses = {
    sm: "w-12 h-12 text-xs",
    md: "w-16 h-16 text-sm",
    lg: "w-20 h-20 text-base",
  };

  return (
    <div className="flex flex-col items-center">
      <div
        className={`${sizeClasses[size]} ${colorConfig[color].light} rounded-full flex items-center justify-center border-4 ${colorConfig[color].bg} border-opacity-20`}
      >
        <span className={`font-bold ${colorConfig[color].text}`}>
          {percentage}%
        </span>
      </div>
      <span className="text-xs text-gray-500 mt-1">Coverage</span>
    </div>
  );
}

// Security Level Indicator
export function SecurityLevelIndicator({ level, size = "md" }) {
  const config = {
    high: {
      icon: FaLock,
      label: "High Security",
      color: "red",
      description: "Highly restricted access",
    },
    medium: {
      icon: FaShieldAlt,
      label: "Medium Security",
      color: "amber",
      description: "Moderately restricted access",
    },
    low: {
      icon: FaUnlock,
      label: "Low Security",
      color: "green",
      description: "General access allowed",
    },
  };

  const {
    icon: Icon,
    label,
    color,
    description,
  } = config[level] || config.medium;

  const colorClasses = {
    red: "bg-red-100 text-red-700 border-red-200",
    amber: "bg-amber-100 text-amber-700 border-amber-200",
    green: "bg-green-100 text-green-700 border-green-200",
  };

  const sizeClasses = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-2 text-base",
  };

  return (
    <span
      className={`${COMPONENT_STYLES.badge.base} ${sizeClasses[size]} ${colorClasses[color]} border`}
      style={{ borderRadius: DESIGN_TOKENS.borderRadius.full }}
      title={description}
    >
      <Icon className="mr-1" />
      {label}
    </span>
  );
}

// Permission Matrix Summary
export function PermissionMatrixSummary({ stats, size = "md" }) {
  const { total, granted, denied, percentage } = stats;

  return (
    <div className="flex items-center space-x-4">
      <PermissionCoverageIndicator percentage={percentage} size={size} />

      <div className="flex space-x-3">
        <div className="text-center">
          <div className="text-lg font-bold text-emerald-600">{granted}</div>
          <div className="text-xs text-gray-500">Granted</div>
        </div>

        <div className="text-center">
          <div className="text-lg font-bold text-red-600">{denied}</div>
          <div className="text-xs text-gray-500">Denied</div>
        </div>

        <div className="text-center">
          <div className="text-lg font-bold text-gray-600">{total}</div>
          <div className="text-xs text-gray-500">Total</div>
        </div>
      </div>
    </div>
  );
}

// Interactive Permission Toggle
export function PermissionToggle({
  permission,
  granted,
  onToggle,
  disabled = false,
  size = "md",
}) {
  const sizeClasses = {
    sm: "w-8 h-4",
    md: "w-10 h-5",
    lg: "w-12 h-6",
  };

  const thumbSizeClasses = {
    sm: "w-3 h-3",
    md: "w-4 h-4",
    lg: "w-5 h-5",
  };

  return (
    <button
      type="button"
      onClick={() => !disabled && onToggle(permission)}
      disabled={disabled}
      className={`${
        sizeClasses[size]
      } relative inline-flex items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
        granted ? "bg-emerald-500" : "bg-gray-300"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span
        className={`${
          thumbSizeClasses[size]
        } inline-block rounded-full bg-white shadow transform transition-transform duration-200 ${
          granted ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

// Tooltip Component for Complex Permissions
export function PermissionTooltip({ children, content, position = "top" }) {
  const [isVisible, setIsVisible] = useState(false);

  const positionClasses = {
    top: "bottom-full left-1/2 transform -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 transform -translate-x-1/2 mt-2",
    left: "right-full top-1/2 transform -translate-y-1/2 mr-2",
    right: "left-full top-1/2 transform -translate-y-1/2 ml-2",
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          className={`absolute z-50 px-3 py-2 text-sm text-white bg-gray-900 rounded-lg shadow-lg ${positionClasses[position]}`}
          style={{
            borderRadius: DESIGN_TOKENS.borderRadius.lg,
            maxWidth: "16rem",
          }}
        >
          {content}
          <div className="absolute w-2 h-2 bg-gray-900 transform rotate-45" />
        </div>
      )}
    </div>
  );
}

export default {
  PermissionLevelIndicator,
  PermissionStatusBadge,
  ActionPermissionIndicator,
  RoleTypeBadge,
  RoleColorIndicator,
  PermissionCoverageIndicator,
  SecurityLevelIndicator,
  PermissionMatrixSummary,
  PermissionToggle,
  PermissionTooltip,
};
