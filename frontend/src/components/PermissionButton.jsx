import React from "react";
import ConditionalRender from "./ConditionalRender";

/**
 * PermissionButton component that shows/hides based on permissions
 * @param {Object} props
 * @param {string|string[]} props.permission - Required permission(s)
 * @param {string|string[]} props.role - Required role(s)
 * @param {string} props.resource - Resource name for permission checking
 * @param {string} props.action - Action name for permission checking
 * @param {Function} props.onClick - Click handler
 * @param {React.ReactNode} props.children - Button content
 * @param {string} props.className - CSS classes
 * @param {boolean} props.disabled - Disabled state
 * @param {string} props.variant - Button variant ('primary', 'secondary', 'danger', 'success')
 * @param {string} props.size - Button size ('sm', 'md', 'lg')
 * @param {Object} props.rest - Other button props
 */
const PermissionButton = ({
  permission,
  role,
  resource,
  action,
  onClick,
  children,
  className = "",
  disabled = false,
  variant = "primary",
  size = "md",
  ...rest
}) => {
  const variantClasses = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white border-transparent",
    secondary: "bg-gray-200 hover:bg-gray-300 text-gray-900 border-gray-300",
    danger: "bg-red-600 hover:bg-red-700 text-white border-transparent",
    success: "bg-green-600 hover:bg-green-700 text-white border-transparent",
    outline: "bg-transparent hover:bg-gray-50 text-gray-700 border-gray-300",
  };

  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  const baseClasses =
    "inline-flex items-center justify-center border font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200";
  const variantClass = variantClasses[variant] || variantClasses.primary;
  const sizeClass = sizeClasses[size] || sizeClasses.md;
  const disabledClass = disabled ? "opacity-50 cursor-not-allowed" : "";

  return (
    <ConditionalRender
      permission={permission}
      role={role}
      resource={resource}
      action={action}
    >
      <button
        onClick={onClick}
        disabled={disabled}
        className={`${baseClasses} ${variantClass} ${sizeClass} ${disabledClass} ${className}`}
        {...rest}
      >
        {children}
      </button>
    </ConditionalRender>
  );
};

/**
 * PermissionIconButton component for icon-only buttons
 * @param {Object} props
 * @param {string|string[]} props.permission - Required permission(s)
 * @param {string|string[]} props.role - Required role(s)
 * @param {string} props.resource - Resource name for permission checking
 * @param {string} props.action - Action name for permission checking
 * @param {Function} props.onClick - Click handler
 * @param {React.ReactNode} props.icon - Icon component
 * @param {string} props.tooltip - Tooltip text
 * @param {string} props.className - CSS classes
 * @param {boolean} props.disabled - Disabled state
 * @param {string} props.variant - Button variant
 * @param {string} props.size - Button size
 */
export const PermissionIconButton = ({
  permission,
  role,
  resource,
  action,
  onClick,
  icon,
  tooltip,
  className = "",
  disabled = false,
  variant = "secondary",
  size = "md",
  ...rest
}) => {
  const sizeClasses = {
    sm: "p-1.5",
    md: "p-2",
    lg: "p-3",
  };

  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
  };

  const sizeClass = sizeClasses[size] || sizeClasses.md;
  const iconSize = iconSizes[size] || iconSizes.md;

  return (
    <PermissionButton
      permission={permission}
      role={role}
      resource={resource}
      action={action}
      onClick={onClick}
      disabled={disabled}
      variant={variant}
      className={`${sizeClass} ${className}`}
      title={tooltip}
      {...rest}
    >
      <span className={iconSize}>{icon}</span>
    </PermissionButton>
  );
};

/**
 * PermissionLink component that shows/hides based on permissions
 * @param {Object} props
 * @param {string|string[]} props.permission - Required permission(s)
 * @param {string|string[]} props.role - Required role(s)
 * @param {string} props.resource - Resource name for permission checking
 * @param {string} props.action - Action name for permission checking
 * @param {string} props.to - Link destination
 * @param {React.ReactNode} props.children - Link content
 * @param {string} props.className - CSS classes
 * @param {boolean} props.external - Whether link is external
 * @param {Object} props.rest - Other link props
 */
export const PermissionLink = ({
  permission,
  role,
  resource,
  action,
  to,
  children,
  className = "",
  external = false,
  ...rest
}) => {
  const baseClasses =
    "text-blue-600 hover:text-blue-800 hover:underline transition-colors duration-200";

  return (
    <ConditionalRender
      permission={permission}
      role={role}
      resource={resource}
      action={action}
    >
      {external ? (
        <a
          href={to}
          target="_blank"
          rel="noopener noreferrer"
          className={`${baseClasses} ${className}`}
          {...rest}
        >
          {children}
        </a>
      ) : (
        <a href={to} className={`${baseClasses} ${className}`} {...rest}>
          {children}
        </a>
      )}
    </ConditionalRender>
  );
};

/**
 * PermissionDropdown component for dropdown menus with permission-based items
 * @param {Object} props
 * @param {React.ReactNode} props.trigger - Dropdown trigger element
 * @param {Array} props.items - Array of dropdown items with permission requirements
 * @param {string} props.className - CSS classes
 */
export const PermissionDropdown = ({ trigger, items = [], className = "" }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className={`relative inline-block text-left ${className}`}>
      <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 z-20 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5">
            <div className="py-1">
              {items.map((item, index) => (
                <ConditionalRender
                  key={index}
                  permission={item.permission}
                  role={item.role}
                  resource={item.resource}
                  action={item.action}
                >
                  <button
                    onClick={() => {
                      item.onClick?.();
                      setIsOpen(false);
                    }}
                    disabled={item.disabled}
                    className={`
                      block w-full text-left px-4 py-2 text-sm text-gray-700 
                      hover:bg-gray-100 hover:text-gray-900 transition-colors duration-200
                      ${item.disabled ? "opacity-50 cursor-not-allowed" : ""}
                      ${item.className || ""}
                    `}
                  >
                    {item.icon && (
                      <span className="inline-block w-5 h-5 mr-2">
                        {item.icon}
                      </span>
                    )}
                    {item.label}
                  </button>
                </ConditionalRender>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default PermissionButton;
export { PermissionButton };
