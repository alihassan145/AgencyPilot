import React from "react";
import {
  LAYOUT_CLASSES,
  createPageLayout,
  createCardLayout,
} from "../styles/layoutSystem";

/**
 * StandardPageLayout - Consistent page layout wrapper
 * Provides standardized spacing, containers, and responsive behavior
 */
export function StandardPageLayout({
  children,
  title,
  subtitle,
  actions,
  container = "wide",
  background = "bg-gray-50",
  headerActions,
  breadcrumbs,
  className = "",
}) {
  const layout = createPageLayout({ container, background });

  return (
    <div className={`${layout.wrapper} ${className}`}>
      <div className={layout.container}>
        <div className={layout.content}>
          {/* Page Header */}
          {(title || subtitle || actions || breadcrumbs) && (
            <PageHeader
              title={title}
              subtitle={subtitle}
              actions={actions}
              breadcrumbs={breadcrumbs}
              headerActions={headerActions}
            />
          )}

          {/* Page Content */}
          <div className="space-y-6 sm:space-y-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * PageHeader - Standardized page header component
 */
export function PageHeader({
  title,
  subtitle,
  actions,
  breadcrumbs,
  headerActions,
  className = "",
}) {
  return (
    <div className={`${LAYOUT_CLASSES.page.header} ${className}`}>
      {/* Breadcrumbs */}
      {breadcrumbs && (
        <nav className="mb-4" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm text-gray-500">
            {breadcrumbs.map((crumb, index) => (
              <li key={index} className="flex items-center">
                {index > 0 && <span className="mx-2">/</span>}
                {crumb.href ? (
                  <a
                    href={crumb.href}
                    className="hover:text-gray-700 transition-colors"
                  >
                    {crumb.label}
                  </a>
                ) : (
                  <span
                    className={
                      index === breadcrumbs.length - 1
                        ? "text-gray-900 font-medium"
                        : ""
                    }
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Header Content */}
      <div className={LAYOUT_CLASSES.flex.between}>
        <div className="min-w-0 flex-1">
          {title && (
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="text-base sm:text-lg text-gray-600 max-w-3xl">
              {subtitle}
            </p>
          )}
        </div>

        {/* Header Actions */}
        {(actions || headerActions) && (
          <div className="ml-4 flex-shrink-0">
            <div className="flex items-center space-x-3">
              {headerActions}
              {actions}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * StandardCard - Consistent card component
 */
export function StandardCard({
  children,
  title,
  subtitle,
  actions,
  padding = "medium",
  shadow = "sm",
  className = "",
  headerClassName = "",
  contentClassName = "",
}) {
  const cardClasses = createCardLayout({ padding: "none", shadow });

  return (
    <div className={`${cardClasses} ${className}`}>
      {/* Card Header */}
      {(title || subtitle || actions) && (
        <div
          className={`px-6 py-4 border-b border-gray-200 ${headerClassName}`}
        >
          <div className={LAYOUT_CLASSES.flex.between}>
            <div className="min-w-0 flex-1">
              {title && (
                <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              )}
              {subtitle && (
                <p className="mt-1 text-sm text-gray-600">{subtitle}</p>
              )}
            </div>
            {actions && <div className="ml-4 flex-shrink-0">{actions}</div>}
          </div>
        </div>
      )}

      {/* Card Content */}
      <div className={`${getPaddingClass(padding)} ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
}

/**
 * StandardGrid - Responsive grid layout
 */
export function StandardGrid({
  children,
  columns = { mobile: 1, tablet: 2, desktop: 3 },
  gap = "medium",
  className = "",
}) {
  const gapClass = {
    small: "gap-4",
    medium: "gap-6",
    large: "gap-8",
  }[gap];

  const gridClass = `grid grid-cols-${columns.mobile} md:grid-cols-${columns.tablet} lg:grid-cols-${columns.desktop} ${gapClass}`;

  return <div className={`${gridClass} ${className}`}>{children}</div>;
}

/**
 * StandardSection - Page section wrapper
 */
export function StandardSection({
  children,
  title,
  subtitle,
  actions,
  className = "",
  spacing = "large",
}) {
  const spacingClass = {
    small: "mb-6",
    medium: "mb-8",
    large: "mb-12",
  }[spacing];

  return (
    <section className={`${spacingClass} ${className}`}>
      {(title || subtitle || actions) && (
        <div className="mb-6">
          <div className={LAYOUT_CLASSES.flex.between}>
            <div>
              {title && (
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-gray-600">{subtitle}</p>}
            </div>
            {actions && <div className="ml-4">{actions}</div>}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * StandardStats - Statistics cards grid
 */
export function StandardStats({ stats, className = "" }) {
  return (
    <StandardGrid
      columns={{ mobile: 1, tablet: 2, desktop: 4 }}
      gap="medium"
      className={className}
    >
      {stats.map((stat, index) => (
        <StatCard key={index} {...stat} />
      ))}
    </StandardGrid>
  );
}

/**
 * StatCard - Individual statistic card
 */
export function StatCard({
  title,
  value,
  subtitle,
  icon,
  color = "blue",
  trend,
  className = "",
}) {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    orange: "from-orange-500 to-orange-600",
    purple: "from-purple-500 to-purple-600",
    red: "from-red-500 to-red-600",
    gray: "from-gray-500 to-gray-600",
  };

  return (
    <div
      className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
          {trend && (
            <div
              className={`flex items-center mt-2 text-xs ${
                trend.direction === "up"
                  ? "text-green-600"
                  : trend.direction === "down"
                  ? "text-red-600"
                  : "text-gray-600"
              }`}
            >
              <span className="mr-1">
                {trend.direction === "up"
                  ? "↗"
                  : trend.direction === "down"
                  ? "↘"
                  : "→"}
              </span>
              {trend.value}
            </div>
          )}
        </div>
        {icon && (
          <div
            className={`p-3 rounded-lg bg-gradient-to-r ${colorClasses[color]} text-white`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * StandardTable - Responsive table wrapper
 */
export function StandardTable({ children, className = "", responsive = true }) {
  return (
    <div className={`${responsive ? "overflow-x-auto" : ""} ${className}`}>
      <table className="min-w-full divide-y divide-gray-200">{children}</table>
    </div>
  );
}

/**
 * StandardModal - Consistent modal layout
 */
export function StandardModal({
  children,
  title,
  subtitle,
  actions,
  onClose,
  size = "medium",
  className = "",
}) {
  const sizeClasses = {
    small: "max-w-md",
    medium: "max-w-lg",
    large: "max-w-2xl",
    xlarge: "max-w-4xl",
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        />

        <div
          className={`inline-block w-full ${sizeClasses[size]} p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl ${className}`}
        >
          {/* Modal Header */}
          {(title || subtitle) && (
            <div className="mb-6">
              <div className={LAYOUT_CLASSES.flex.between}>
                <div>
                  {title && (
                    <h3 className="text-lg font-semibold text-gray-900">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="mt-1 text-sm text-gray-600">{subtitle}</p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <span className="sr-only">Close</span>✕
                </button>
              </div>
            </div>
          )}

          {/* Modal Content */}
          <div className="mb-6">{children}</div>

          {/* Modal Actions */}
          {actions && (
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              {actions}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Helper function to get padding classes
function getPaddingClass(padding) {
  const paddingClasses = {
    none: "",
    small: "p-4",
    medium: "p-6",
    large: "p-8",
  };
  return paddingClasses[padding] || paddingClasses.medium;
}

// Export all components
export default {
  StandardPageLayout,
  PageHeader,
  StandardCard,
  StandardGrid,
  StandardSection,
  StandardStats,
  StatCard,
  StandardTable,
  StandardModal,
};
