import React from "react";
import {
  FaExclamationTriangle,
  FaExclamationCircle,
  FaCheckCircle,
  FaInfoCircle,
  FaTimes,
} from "react-icons/fa";
import { DESIGN_TOKENS, COMPONENT_STYLES } from "../styles/roleDesignSystem";

// Consistent Error Message Component
export function ErrorMessage({
  message,
  type = "error",
  onDismiss,
  className = "",
  role = "alert",
}) {
  const typeConfig = {
    error: {
      icon: FaExclamationCircle,
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
      textColor: "text-red-800",
      iconColor: "text-red-500",
    },
    warning: {
      icon: FaExclamationTriangle,
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200",
      textColor: "text-amber-800",
      iconColor: "text-amber-500",
    },
    success: {
      icon: FaCheckCircle,
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200",
      textColor: "text-emerald-800",
      iconColor: "text-emerald-500",
    },
    info: {
      icon: FaInfoCircle,
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      textColor: "text-blue-800",
      iconColor: "text-blue-500",
    },
  };

  const config = typeConfig[type] || typeConfig.error;
  const Icon = config.icon;

  return (
    <div
      className={`${config.bgColor} ${config.borderColor} ${config.textColor} border rounded-lg ${className}`}
      style={{
        padding: DESIGN_TOKENS.spacing.lg,
        borderRadius: DESIGN_TOKENS.borderRadius.lg,
      }}
      role={role}
      aria-live={type === "error" ? "assertive" : "polite"}
    >
      <div className="flex items-start">
        <Icon
          className={`${config.iconColor} flex-shrink-0 mt-0.5`}
          aria-hidden="true"
        />
        <div className="ml-3 flex-1">
          <p className="text-sm font-medium">{message}</p>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`ml-3 ${config.textColor} hover:opacity-75 focus:ring-2 focus:ring-offset-2 focus:ring-current rounded`}
            aria-label="Dismiss message"
          >
            <FaTimes className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// Form Validation Error Component
export function ValidationError({ errors = [], fieldName, className = "" }) {
  if (!errors.length) return null;

  const errorId = `${fieldName}-errors`;

  return (
    <div
      id={errorId}
      className={`mt-2 ${className}`}
      role="alert"
      aria-live="polite"
    >
      {errors.length === 1 ? (
        <p className="text-sm text-red-600 flex items-center">
          <FaExclamationCircle
            className="mr-2 flex-shrink-0"
            aria-hidden="true"
          />
          {errors[0]}
        </p>
      ) : (
        <div>
          <p className="text-sm text-red-600 font-medium mb-1">
            Please fix the following errors:
          </p>
          <ul className="text-sm text-red-600 space-y-1">
            {errors.map((error, index) => (
              <li key={index} className="flex items-start">
                <FaExclamationCircle
                  className="mr-2 mt-0.5 flex-shrink-0"
                  aria-hidden="true"
                />
                {error}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Loading Error State Component
export function LoadingError({
  error,
  onRetry,
  retryLabel = "Try Again",
  className = "",
}) {
  return (
    <div
      className={`text-center py-12 ${className}`}
      role="alert"
      aria-live="assertive"
    >
      <FaExclamationTriangle
        className="mx-auto text-4xl text-red-500 mb-4"
        aria-hidden="true"
      />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        Something went wrong
      </h3>
      <p className="text-gray-600 mb-6 max-w-md mx-auto">
        {error || "An unexpected error occurred while loading this content."}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes.md} bg-indigo-600 hover:bg-indigo-700 text-white focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2`}
          style={{
            borderRadius: DESIGN_TOKENS.borderRadius.lg,
            transition: DESIGN_TOKENS.transitions.normal,
          }}
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}

// Empty State Component
export function EmptyState({
  icon: Icon = FaInfoCircle,
  title,
  description,
  action,
  className = "",
}) {
  return (
    <div className={`text-center py-12 ${className}`}>
      <Icon
        className="mx-auto text-4xl text-gray-400 mb-4"
        aria-hidden="true"
      />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 mb-6 max-w-md mx-auto">{description}</p>
      {action}
    </div>
  );
}

// Permission Denied Component
export function PermissionDenied({
  message = "You don't have permission to access this resource.",
  contactInfo,
  className = "",
}) {
  return (
    <div
      className={`text-center py-12 ${className}`}
      role="alert"
      aria-live="polite"
    >
      <div className="text-6xl mb-6" role="img" aria-label="Access denied">
        🔒
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
      <p className="text-gray-600 mb-6 max-w-md mx-auto">{message}</p>
      {contactInfo && <p className="text-sm text-gray-500">{contactInfo}</p>}
    </div>
  );
}

// Form Field Error Wrapper
export function FormFieldWithError({
  children,
  error,
  fieldId,
  className = "",
}) {
  const hasError = !!error;
  const errorId = hasError ? `${fieldId}-error` : undefined;

  return (
    <div className={className}>
      {React.cloneElement(children, {
        "aria-invalid": hasError,
        "aria-describedby": errorId,
        className: `${children.props.className || ""} ${
          hasError
            ? "border-red-300 focus:border-red-500 focus:ring-red-500"
            : ""
        }`,
      })}
      {hasError && (
        <p id={errorId} className="mt-2 text-sm text-red-600" role="alert">
          <FaExclamationCircle className="inline mr-1" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

// Confirmation Dialog Component
export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  type = "warning",
}) {
  const typeConfig = {
    warning: {
      icon: FaExclamationTriangle,
      iconColor: "text-amber-500",
      confirmButtonClass:
        "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500",
    },
    danger: {
      icon: FaExclamationCircle,
      iconColor: "text-red-500",
      confirmButtonClass: "bg-red-600 hover:bg-red-700 focus:ring-red-500",
    },
    info: {
      icon: FaInfoCircle,
      iconColor: "text-blue-500",
      confirmButtonClass: "bg-blue-600 hover:bg-blue-700 focus:ring-blue-500",
    },
  };

  const config = typeConfig[type] || typeConfig.warning;
  const Icon = config.icon;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
          aria-hidden="true"
        />

        <div
          className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
          aria-describedby="dialog-description"
        >
          <div className="flex items-center mb-4">
            <Icon
              className={`${config.iconColor} mr-3 text-xl`}
              aria-hidden="true"
            />
            <h3
              id="dialog-title"
              className="text-lg font-semibold text-gray-900"
            >
              {title}
            </h3>
          </div>

          <p id="dialog-description" className="text-gray-600 mb-6">
            {message}
          </p>

          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes.md} ${COMPONENT_STYLES.button.variants.secondary}`}
              style={{
                borderRadius: DESIGN_TOKENS.borderRadius.lg,
                transition: DESIGN_TOKENS.transitions.normal,
              }}
            >
              {cancelLabel}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`${COMPONENT_STYLES.button.base} ${COMPONENT_STYLES.button.sizes.md} ${config.confirmButtonClass} text-white focus:ring-2 focus:ring-offset-2`}
              style={{
                borderRadius: DESIGN_TOKENS.borderRadius.lg,
                transition: DESIGN_TOKENS.transitions.normal,
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Global Error Boundary Hook
export function useErrorHandler() {
  const [error, setError] = React.useState(null);

  const handleError = React.useCallback((error, errorInfo) => {
    console.error("Error caught by error handler:", error, errorInfo);
    setError(error);
  }, []);

  const clearError = React.useCallback(() => {
    setError(null);
  }, []);

  return {
    error,
    handleError,
    clearError,
    hasError: !!error,
  };
}

export default {
  ErrorMessage,
  ValidationError,
  LoadingError,
  EmptyState,
  PermissionDenied,
  FormFieldWithError,
  ConfirmationDialog,
  useErrorHandler,
};
