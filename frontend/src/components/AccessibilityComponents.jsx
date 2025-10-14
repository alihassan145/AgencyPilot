import React, { useRef, useEffect, useState } from "react";
import { DESIGN_TOKENS, COMPONENT_STYLES } from "../styles/roleDesignSystem";

// Screen Reader Only Text Component
export function ScreenReaderOnly({ children }) {
  return <span className="sr-only">{children}</span>;
}

// Accessible Button Component
export function AccessibleButton({
  children,
  onClick,
  disabled = false,
  ariaLabel,
  ariaDescribedBy,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  return (
    <button
      {...props}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes[size]} ${COMPONENT_STYLES.button.variants[variant]} ${className} focus:ring-2 focus:ring-offset-2 focus:outline-none`}
      style={{
        borderRadius: DESIGN_TOKENS.borderRadius.lg,
        transition: DESIGN_TOKENS.transitions.normal,
      }}
    >
      {children}
    </button>
  );
}

// Accessible Modal Component with Focus Management
export function AccessibleModal({
  isOpen,
  onClose,
  title,
  children,
  className = "",
  initialFocusRef,
  finalFocusRef,
}) {
  const modalRef = useRef(null);
  const previousActiveElement = useRef(null);

  useEffect(() => {
    if (isOpen) {
      // Store the previously focused element
      previousActiveElement.current = document.activeElement;

      // Focus the modal or initial focus element
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else if (modalRef.current) {
        modalRef.current.focus();
      }

      // Trap focus within modal
      const handleKeyDown = (e) => {
        if (e.key === "Escape") {
          onClose();
        }

        if (e.key === "Tab") {
          trapFocus(e, modalRef.current);
        }
      };

      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    } else {
      // Return focus to the previously focused element
      if (finalFocusRef?.current) {
        finalFocusRef.current.focus();
      } else if (previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    }
  }, [isOpen, onClose, initialFocusRef, finalFocusRef]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container */}
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          ref={modalRef}
          className={`inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl ${className}`}
          tabIndex={-1}
        >
          {title && (
            <h2
              id="modal-title"
              className="text-lg font-semibold text-gray-900 mb-4"
            >
              {title}
            </h2>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

// Accessible Form Field Component
export function AccessibleFormField({
  label,
  id,
  error,
  helpText,
  required = false,
  children,
  className = "",
}) {
  const errorId = error ? `${id}-error` : undefined;
  const helpId = helpText ? `${id}-help` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
        {required && (
          <span className="text-red-500 ml-1" aria-label="required">
            *
          </span>
        )}
      </label>

      {React.cloneElement(children, {
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? "true" : "false",
        "aria-required": required,
      })}

      {helpText && (
        <p id={helpId} className="text-sm text-gray-600">
          {helpText}
        </p>
      )}

      {error && (
        <p id={errorId} className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// Accessible Toggle Switch Component
export function AccessibleToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = "md",
  className = "",
}) {
  const toggleId = `toggle-${Math.random().toString(36).substr(2, 9)}`;

  const sizeClasses = {
    sm: { switch: "w-8 h-4", thumb: "w-3 h-3" },
    md: { switch: "w-10 h-5", thumb: "w-4 h-4" },
    lg: { switch: "w-12 h-6", thumb: "w-5 h-5" },
  };

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div className="flex-1">
        <label
          htmlFor={toggleId}
          className="text-sm font-medium text-gray-900 cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="text-sm text-gray-600 mt-1">{description}</p>
        )}
      </div>

      <button
        type="button"
        id={toggleId}
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${toggleId}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`${
          sizeClasses[size].switch
        } relative inline-flex items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
          checked ? "bg-indigo-600" : "bg-gray-300"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <ScreenReaderOnly>{checked ? "Enabled" : "Disabled"}</ScreenReaderOnly>
        <span
          className={`${
            sizeClasses[size].thumb
          } inline-block rounded-full bg-white shadow transform transition-transform duration-200 ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

// Accessible Permission Matrix Component
export function AccessiblePermissionMatrix({
  permissions,
  onToggle,
  canEdit = false,
  groupedPermissions = {},
}) {
  const [focusedGroup, setFocusedGroup] = useState(null);
  const [focusedPermission, setFocusedPermission] = useState(null);

  const handleKeyNavigation = (e, groupIndex, permissionIndex) => {
    const groups = Object.keys(groupedPermissions);
    const currentGroup = groups[groupIndex];
    const currentPermissions = groupedPermissions[currentGroup] || [];

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (permissionIndex < currentPermissions.length - 1) {
          setFocusedPermission(permissionIndex + 1);
        } else if (groupIndex < groups.length - 1) {
          setFocusedGroup(groupIndex + 1);
          setFocusedPermission(0);
        }
        break;

      case "ArrowUp":
        e.preventDefault();
        if (permissionIndex > 0) {
          setFocusedPermission(permissionIndex - 1);
        } else if (groupIndex > 0) {
          setFocusedGroup(groupIndex - 1);
          const prevGroup = groups[groupIndex - 1];
          const prevPermissions = groupedPermissions[prevGroup] || [];
          setFocusedPermission(prevPermissions.length - 1);
        }
        break;

      case "Enter":
      case " ":
        e.preventDefault();
        if (canEdit) {
          const permission = currentPermissions[permissionIndex];
          onToggle(permission.key);
        }
        break;
    }
  };

  return (
    <div role="grid" aria-label="Permission matrix" className="space-y-4">
      {Object.entries(groupedPermissions).map(
        ([groupName, groupPermissions], groupIndex) => (
          <div
            key={groupName}
            role="rowgroup"
            aria-labelledby={`group-${groupIndex}-label`}
            className="bg-white border border-gray-200 rounded-lg shadow-sm"
          >
            <div className="px-6 py-4 border-b border-gray-200">
              <h3
                id={`group-${groupIndex}-label`}
                className="text-lg font-semibold text-gray-900"
              >
                {groupName}
                <ScreenReaderOnly>
                  permission group with {groupPermissions.length} permissions
                </ScreenReaderOnly>
              </h3>
            </div>

            <div
              role="row"
              className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {groupPermissions.map((permission, permissionIndex) => (
                <div
                  key={permission.key}
                  className={`p-3 border rounded-lg transition-all ${
                    permission.granted
                      ? "bg-emerald-50 border-emerald-200"
                      : "bg-white border-gray-200"
                  } ${
                    focusedGroup === groupIndex &&
                    focusedPermission === permissionIndex
                      ? "ring-2 ring-indigo-500"
                      : ""
                  }`}
                  tabIndex={canEdit ? 0 : -1}
                  onKeyDown={(e) =>
                    handleKeyNavigation(e, groupIndex, permissionIndex)
                  }
                  onFocus={() => {
                    setFocusedGroup(groupIndex);
                    setFocusedPermission(permissionIndex);
                  }}
                  onClick={() => canEdit && onToggle(permission.key)}
                  aria-label={`${
                    permission.label || permission.key
                  } permission, ${permission.granted ? "granted" : "denied"}${
                    canEdit ? ", press Enter or Space to toggle" : ""
                  }`}
                  aria-pressed={canEdit ? permission.granted : undefined}
                  role={canEdit ? "button" : "gridcell"}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {permission.label || permission.key}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        permission.granted ? "text-emerald-700" : "text-red-700"
                      }`}
                      aria-hidden="true"
                    >
                      {permission.granted ? "GRANTED" : "DENIED"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
}

// High Contrast Mode Support
export function HighContrastProvider({ children }) {
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    // Check for user preference
    const mediaQuery = window.matchMedia("(prefers-contrast: high)");
    setHighContrast(mediaQuery.matches);

    const handleChange = (e) => setHighContrast(e.matches);
    mediaQuery.addEventListener("change", handleChange);

    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (highContrast) {
      document.documentElement.classList.add("high-contrast");
    } else {
      document.documentElement.classList.remove("high-contrast");
    }
  }, [highContrast]);

  return (
    <div className={highContrast ? "high-contrast-mode" : ""}>{children}</div>
  );
}

// Accessible Role Selector Component
export function AccessibleRoleSelector({
  roles,
  selectedRole,
  onRoleChange,
  disabled = false,
  label = "Select Role",
}) {
  const selectId = `role-select-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className="space-y-2">
      <label
        htmlFor={selectId}
        className="block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <select
        id={selectId}
        value={selectedRole}
        onChange={(e) => onRoleChange(e.target.value)}
        disabled={disabled}
        className="block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-describedby={`${selectId}-help`}
      >
        <option value="">Choose a role...</option>
        {roles.map((role) => (
          <option key={role.name} value={role.name}>
            {role.displayName || role.name}
            {role.isCustom ? " (Custom)" : " (System)"}
          </option>
        ))}
      </select>
      <p id={`${selectId}-help`} className="text-sm text-gray-600">
        Select a role to view or modify its permissions
      </p>
    </div>
  );
}

// Focus Trap Utility
function trapFocus(e, container) {
  if (!container) return;

  const focusableElements = container.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  if (e.shiftKey) {
    if (document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    }
  } else {
    if (document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  }
}

// Accessible Error Boundary Component
export class AccessibleErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Optionally log error details to a monitoring service
    // console.error('AccessibleErrorBoundary caught:', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    const { hasError } = this.state;
    const { children, fallback } = this.props;

    if (hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="p-6 bg-red-50 border border-red-200 rounded-lg"
        >
          <h2 className="text-lg font-semibold text-red-900 mb-2">
            Something went wrong
          </h2>
          <p className="text-red-700 mb-4">
            An error occurred while loading this content. Please try refreshing
            the page.
          </p>
          <button
            onClick={this.handleRetry}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            Try Again
          </button>
          {fallback}
        </div>
      );
    }

    return children;
  }
}

export default {
  ScreenReaderOnly,
  AccessibleButton,
  AccessibleModal,
  AccessibleFormField,
  AccessibleToggle,
  AccessiblePermissionMatrix,
  HighContrastProvider,
  AccessibleRoleSelector,
  AccessibleErrorBoundary,
};
