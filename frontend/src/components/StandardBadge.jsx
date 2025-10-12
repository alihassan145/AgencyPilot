import React from "react";
import { COMPONENT_STYLES } from "../styles/roleDesignSystem";

/**
 * StandardBadge - Consistent badge component for status indicators
 */
export function StandardBadge({
  children,
  variant = "default",
  size = "sm",
  icon,
  iconPosition = "left",
  className = "",
  ...props
}) {
  const baseClasses = COMPONENT_STYLES.badge.base;
  const sizeClasses = COMPONENT_STYLES.badge.sizes[size];
  const variantClasses = COMPONENT_STYLES.badge.variants[variant];

  const badgeClasses = `${baseClasses} ${sizeClasses} ${variantClasses} ${className}`;

  return (
    <span className={badgeClasses} {...props}>
      {icon && iconPosition === "left" && <span className="mr-1">{icon}</span>}
      {children}
      {icon && iconPosition === "right" && <span className="ml-1">{icon}</span>}
    </span>
  );
}

/**
 * StandardStatusBadge - Status-specific badge with predefined colors
 */
export function StandardStatusBadge({
  status,
  size = "sm",
  className = "",
  ...props
}) {
  const statusConfig = {
    active: { variant: "success", text: "Active" },
    inactive: { variant: "default", text: "Inactive" },
    pending: { variant: "warning", text: "Pending" },
    approved: { variant: "success", text: "Approved" },
    rejected: { variant: "error", text: "Rejected" },
    draft: { variant: "default", text: "Draft" },
    published: { variant: "primary", text: "Published" },
    archived: { variant: "default", text: "Archived" },
    completed: { variant: "success", text: "Completed" },
    in_progress: { variant: "primary", text: "In Progress" },
    todo: { variant: "default", text: "To Do" },
    overdue: { variant: "error", text: "Overdue" },
    on_time: { variant: "success", text: "On Time" },
    at_risk: { variant: "warning", text: "At Risk" },
  };

  const config = statusConfig[status] || { variant: "default", text: status };

  return (
    <StandardBadge
      variant={config.variant}
      size={size}
      className={className}
      {...props}
    >
      {config.text}
    </StandardBadge>
  );
}

/**
 * StandardRoleBadge - Role-specific badge with role colors
 */
export function StandardRoleBadge({
  role,
  size = "sm",
  className = "",
  ...props
}) {
  const roleConfig = {
    admin: { variant: "error", text: "Admin" },
    manager: { variant: "warning", text: "Manager" },
    employee: { variant: "primary", text: "Employee" },
    client: { variant: "success", text: "Client" },
  };

  const config = roleConfig[role?.toLowerCase()] || {
    variant: "default",
    text: role,
  };

  return (
    <StandardBadge
      variant={config.variant}
      size={size}
      className={className}
      {...props}
    >
      {config.text}
    </StandardBadge>
  );
}

/**
 * StandardAccessLevelBadge - Access level badge with appropriate colors
 */
export function StandardAccessLevelBadge({
  level,
  size = "xs",
  className = "",
  ...props
}) {
  const levelConfig = {
    all: { variant: "success", text: "All" },
    team: { variant: "primary", text: "Team" },
    self: { variant: "warning", text: "Self" },
    none: { variant: "default", text: "None" },
  };

  const config = levelConfig[level?.toLowerCase()] || {
    variant: "default",
    text: level,
  };

  return (
    <StandardBadge
      variant={config.variant}
      size={size}
      className={className}
      {...props}
    >
      {config.text}
    </StandardBadge>
  );
}

/**
 * StandardCountBadge - Numeric count badge (e.g., notification count)
 */
export function StandardCountBadge({
  count,
  max = 99,
  variant = "error",
  size = "xs",
  className = "",
  ...props
}) {
  if (!count || count <= 0) return null;

  const displayCount = count > max ? `${max}+` : count.toString();

  return (
    <StandardBadge
      variant={variant}
      size={size}
      className={`${className} min-w-0 flex-shrink-0`}
      {...props}
    >
      {displayCount}
    </StandardBadge>
  );
}

/**
 * StandardDotBadge - Simple dot indicator
 */
export function StandardDotBadge({
  variant = "primary",
  size = "sm",
  className = "",
  ...props
}) {
  const sizeClasses = {
    xs: "w-1.5 h-1.5",
    sm: "w-2 h-2",
    md: "w-2.5 h-2.5",
    lg: "w-3 h-3",
  };

  const variantClasses = {
    default: "bg-gray-400",
    primary: "bg-blue-500",
    success: "bg-green-500",
    warning: "bg-orange-500",
    error: "bg-red-500",
    info: "bg-indigo-500",
  };

  return (
    <span
      className={`inline-block rounded-full ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}

export default {
  StandardBadge,
  StandardStatusBadge,
  StandardRoleBadge,
  StandardAccessLevelBadge,
  StandardCountBadge,
  StandardDotBadge,
};
