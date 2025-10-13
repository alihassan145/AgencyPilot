import React from "react";
import { COMPONENT_STYLES } from "../styles/roleDesignSystem";

/**
 * StandardForm - Consistent form wrapper component
 */
export function StandardForm({ children, onSubmit, className = "", ...props }) {
  return (
    <form onSubmit={onSubmit} className={`space-y-4 ${className}`} {...props}>
      {children}
    </form>
  );
}

/**
 * StandardInput - Consistent input field component
 */
export function StandardInput({
  label,
  error,
  success,
  helperText,
  required = false,
  size = "md",
  variant = "default",
  className = "",
  labelClassName = "",
  inputClassName = "",
  ...props
}) {
  const baseClasses = COMPONENT_STYLES.input.base;
  const sizeClasses = COMPONENT_STYLES.input.sizes[size];

  // Determine variant based on error/success state
  let inputVariant = variant;
  if (error) inputVariant = "error";
  else if (success) inputVariant = "success";

  const variantClasses = COMPONENT_STYLES.input.variants[inputVariant];
  const inputClasses = `${baseClasses} ${sizeClasses} ${variantClasses} ${inputClassName}`;

  return (
    <div className={className}>
      {label && (
        <label
          className={`block text-sm font-medium text-gray-700 mb-1 ${labelClassName}`}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <input className={inputClasses} {...props} />

      {(error || success || helperText) && (
        <div className="mt-1">
          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && <p className="text-sm text-green-600">{success}</p>}
          {helperText && !error && !success && (
            <p className="text-sm text-gray-500">{helperText}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * StandardTextarea - Consistent textarea component
 */
export function StandardTextarea({
  label,
  error,
  success,
  helperText,
  required = false,
  size = "md",
  variant = "default",
  rows = 3,
  className = "",
  labelClassName = "",
  textareaClassName = "",
  ...props
}) {
  const baseClasses = COMPONENT_STYLES.input.base;
  const sizeClasses = COMPONENT_STYLES.input.sizes[size];

  // Determine variant based on error/success state
  let inputVariant = variant;
  if (error) inputVariant = "error";
  else if (success) inputVariant = "success";

  const variantClasses = COMPONENT_STYLES.input.variants[inputVariant];
  const textareaClasses = `${baseClasses} ${sizeClasses} ${variantClasses} ${textareaClassName}`;

  return (
    <div className={className}>
      {label && (
        <label
          className={`block text-sm font-medium text-gray-700 mb-1 ${labelClassName}`}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <textarea rows={rows} className={textareaClasses} {...props} />

      {(error || success || helperText) && (
        <div className="mt-1">
          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && <p className="text-sm text-green-600">{success}</p>}
          {helperText && !error && !success && (
            <p className="text-sm text-gray-500">{helperText}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * StandardSelect - Consistent select dropdown component
 */
export function StandardSelect({
  label,
  error,
  success,
  helperText,
  required = false,
  size = "md",
  variant = "default",
  options = [],
  placeholder = "Select an option...",
  className = "",
  labelClassName = "",
  selectClassName = "",
  ...props
}) {
  const baseClasses = COMPONENT_STYLES.input.base;
  const sizeClasses = COMPONENT_STYLES.input.sizes[size];

  // Determine variant based on error/success state
  let inputVariant = variant;
  if (error) inputVariant = "error";
  else if (success) inputVariant = "success";

  const variantClasses = COMPONENT_STYLES.input.variants[inputVariant];
  const selectClasses = `${baseClasses} ${sizeClasses} ${variantClasses} ${selectClassName}`;

  return (
    <div className={className}>
      {label && (
        <label
          className={`block text-sm font-medium text-gray-700 mb-1 ${labelClassName}`}
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <select className={selectClasses} {...props}>
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option, index) => (
          <option key={index} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {(error || success || helperText) && (
        <div className="mt-1">
          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && <p className="text-sm text-green-600">{success}</p>}
          {helperText && !error && !success && (
            <p className="text-sm text-gray-500">{helperText}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * StandardCheckbox - Consistent checkbox component
 */
export function StandardCheckbox({
  label,
  error,
  helperText,
  size = "md",
  className = "",
  labelClassName = "",
  ...props
}) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  return (
    <div className={className}>
      <div className="flex items-start">
        <input
          type="checkbox"
          className={`${sizeClasses[size]} text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 focus:ring-offset-0`}
          {...props}
        />
        {label && (
          <label className={`ml-2 text-sm text-gray-700 ${labelClassName}`}>
            {label}
          </label>
        )}
      </div>

      {(error || helperText) && (
        <div className="mt-1 ml-7">
          {error && <p className="text-sm text-red-600">{error}</p>}
          {helperText && !error && (
            <p className="text-sm text-gray-500">{helperText}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * StandardRadioGroup - Consistent radio button group
 */
export function StandardRadioGroup({
  label,
  error,
  helperText,
  options = [],
  name,
  value,
  onChange,
  orientation = "vertical",
  size = "md",
  className = "",
  labelClassName = "",
}) {
  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  const orientationClasses = {
    horizontal: "flex space-x-4",
    vertical: "space-y-2",
  };

  return (
    <div className={className}>
      {label && (
        <label
          className={`block text-sm font-medium text-gray-700 mb-2 ${labelClassName}`}
        >
          {label}
        </label>
      )}

      <div className={orientationClasses[orientation]}>
        {options.map((option, index) => (
          <div key={index} className="flex items-center">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={onChange}
              className={`${sizeClasses[size]} text-blue-600 border-gray-300 focus:ring-blue-500 focus:ring-2 focus:ring-offset-0`}
            />
            <label className="ml-2 text-sm text-gray-700">{option.label}</label>
          </div>
        ))}
      </div>

      {(error || helperText) && (
        <div className="mt-1">
          {error && <p className="text-sm text-red-600">{error}</p>}
          {helperText && !error && (
            <p className="text-sm text-gray-500">{helperText}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * StandardFormGroup - Form field grouping container
 */
export function StandardFormGroup({
  children,
  title,
  description,
  className = "",
}) {
  return (
    <div className={`space-y-4 ${className}`}>
      {(title || description) && (
        <div className="border-b border-gray-200 pb-4">
          {title && (
            <h3 className="text-lg font-medium text-gray-900">{title}</h3>
          )}
          {description && (
            <p className="mt-1 text-sm text-gray-600">{description}</p>
          )}
        </div>
      )}
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export default {
  StandardInput,
  StandardTextarea,
  StandardSelect,
  StandardCheckbox,
  StandardRadioGroup,
  StandardFormGroup,
  StandardForm,
};
