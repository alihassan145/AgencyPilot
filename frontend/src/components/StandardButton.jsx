import React from "react";
import { COMPONENT_STYLES } from "../styles/roleDesignSystem";

/**
 * StandardButton - Consistent button component with unified styling
 */
export function StandardButton({
  children,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  iconPosition = "left",
  className = "",
  onClick,
  type = "button",
  ...props
}) {
  const baseClasses = COMPONENT_STYLES.button.base;
  const sizeClasses = COMPONENT_STYLES.button.sizes[size];
  const variantClasses = COMPONENT_STYLES.button.variants[variant];

  const buttonClasses = `${baseClasses} ${sizeClasses} ${variantClasses} ${className}`;

  const handleClick = (e) => {
    if (!disabled && !loading && onClick) {
      onClick(e);
    }
  };

  return (
    <button
      type={type}
      className={buttonClasses}
      disabled={disabled || loading}
      onClick={handleClick}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      )}

      {!loading && icon && iconPosition === "left" && (
        <span className="mr-2">{icon}</span>
      )}

      {children}

      {!loading && icon && iconPosition === "right" && (
        <span className="ml-2">{icon}</span>
      )}
    </button>
  );
}

/**
 * StandardIconButton - Icon-only button variant
 */
export function StandardIconButton({
  icon,
  variant = "ghost",
  size = "md",
  disabled = false,
  loading = false,
  className = "",
  title,
  onClick,
  ...props
}) {
  const baseClasses = COMPONENT_STYLES.button.base;
  const sizeClasses = COMPONENT_STYLES.button.sizes[size];
  const variantClasses = COMPONENT_STYLES.button.variants[variant];

  // Adjust padding for icon-only buttons
  const iconSizeClasses = {
    xs: "p-1",
    sm: "p-1.5",
    md: "p-2",
    lg: "p-2.5",
    xl: "p-3",
  };

  const buttonClasses = `${baseClasses} ${iconSizeClasses[size]} ${variantClasses} ${className}`;

  const handleClick = (e) => {
    if (!disabled && !loading && onClick) {
      onClick(e);
    }
  };

  return (
    <button
      type="button"
      className={buttonClasses}
      disabled={disabled || loading}
      onClick={handleClick}
      title={title}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      ) : (
        icon
      )}
    </button>
  );
}

/**
 * StandardButtonGroup - Group of related buttons
 */
export function StandardButtonGroup({
  children,
  orientation = "horizontal",
  className = "",
}) {
  const orientationClasses = {
    horizontal: "flex space-x-2",
    vertical: "flex flex-col space-y-2",
  };

  return (
    <div className={`${orientationClasses[orientation]} ${className}`}>
      {children}
    </div>
  );
}

export default {
  StandardButton,
  StandardIconButton,
  StandardButtonGroup,
};
