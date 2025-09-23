import React, { Suspense, lazy } from "react";
import { usePermissions } from "../hooks/usePermissions";

// Lazy load the heavy role management components
const RoleManagement = lazy(() => import("../pages/admin/RoleManagement"));
const PermissionMatrix = lazy(() => import("./PermissionMatrix"));
const RoleAnalyticsDashboard = lazy(() => import("./RoleAnalyticsDashboard"));
const BulkPermissionUpdates = lazy(() => import("./BulkPermissionUpdates"));
const AuditReportGenerator = lazy(() => import("./AuditReportGenerator"));

// Loading component with skeleton UI
const LoadingSkeleton = ({ type = "default" }) => {
  const skeletonStyles = {
    default: "animate-pulse bg-gray-200 rounded",
    table: "animate-pulse bg-gray-200 rounded h-4 mb-2",
    card: "animate-pulse bg-gray-200 rounded-lg h-32",
    button: "animate-pulse bg-gray-200 rounded h-10 w-24",
  };

  switch (type) {
    case "role-management":
      return (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div className={`${skeletonStyles.default} h-8 w-48`}></div>
            <div className={`${skeletonStyles.button}`}></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`${skeletonStyles.card}`}></div>
            ))}
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={`${skeletonStyles.table}`}></div>
            ))}
          </div>
        </div>
      );

    case "permission-matrix":
      return (
        <div className="space-y-4">
          <div className={`${skeletonStyles.default} h-6 w-32`}></div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className={`${skeletonStyles.default} h-8`}></div>
            ))}
          </div>
        </div>
      );

    case "analytics":
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={`${skeletonStyles.card}`}></div>
            ))}
          </div>
          <div className={`${skeletonStyles.default} h-64`}></div>
        </div>
      );

    default:
      return (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Loading...</span>
        </div>
      );
  }
};

// Error boundary for lazy loaded components
class LazyLoadErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Lazy load error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-medium">Failed to load component</h3>
          <p className="text-red-600 text-sm mt-1">
            {this.state.error?.message ||
              "An error occurred while loading this component."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-2 px-3 py-1 bg-red-100 text-red-800 rounded text-sm hover:bg-red-200"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Main lazy role management wrapper
export const LazyRoleManagementPage = (props) => {
  const { hasPerm } = usePermissions();

  if (!hasPerm("settings-manage-roles")) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">
          You don't have permission to access role management.
        </p>
      </div>
    );
  }

  return (
    <LazyLoadErrorBoundary>
      <Suspense fallback={<LoadingSkeleton type="role-management" />}>
        <RoleManagement {...props} />
      </Suspense>
    </LazyLoadErrorBoundary>
  );
};

// Lazy permission matrix component
export const LazyPermissionMatrix = (props) => {
  return (
    <LazyLoadErrorBoundary>
      <Suspense fallback={<LoadingSkeleton type="permission-matrix" />}>
        <PermissionMatrix {...props} />
      </Suspense>
    </LazyLoadErrorBoundary>
  );
};

// Lazy analytics dashboard
export const LazyRoleAnalyticsDashboard = (props) => {
  const { hasPerm } = usePermissions();

  if (!hasPerm("settings-view")) {
    return null;
  }

  return (
    <LazyLoadErrorBoundary>
      <Suspense fallback={<LoadingSkeleton type="analytics" />}>
        <RoleAnalyticsDashboard {...props} />
      </Suspense>
    </LazyLoadErrorBoundary>
  );
};

// Lazy bulk operations component
export const LazyBulkPermissionUpdates = (props) => {
  const { hasPerm } = usePermissions();

  if (!hasPerm("settings-manage-permissions")) {
    return null;
  }

  return (
    <LazyLoadErrorBoundary>
      <Suspense fallback={<LoadingSkeleton />}>
        <BulkPermissionUpdates {...props} />
      </Suspense>
    </LazyLoadErrorBoundary>
  );
};

// Lazy audit report generator
export const LazyAuditReportGenerator = (props) => {
  const { hasPerm } = usePermissions();

  if (!hasPerm("settings-view")) {
    return null;
  }

  return (
    <LazyLoadErrorBoundary>
      <Suspense fallback={<LoadingSkeleton />}>
        <AuditReportGenerator {...props} />
      </Suspense>
    </LazyLoadErrorBoundary>
  );
};

// Performance monitoring hook for lazy components
export const useComponentPerformance = (componentName) => {
  React.useEffect(() => {
    const startTime = performance.now();

    return () => {
      const endTime = performance.now();
      const loadTime = endTime - startTime;

      // Log performance metrics (could be sent to analytics)
      if (loadTime > 1000) {
        console.warn(
          `Slow component load: ${componentName} took ${loadTime.toFixed(2)}ms`
        );
      } else {
        console.log(
          `Component loaded: ${componentName} in ${loadTime.toFixed(2)}ms`
        );
      }
    };
  }, [componentName]);
};

// Preload components when user hovers over navigation
export const preloadRoleManagementComponents = () => {
  // Preload components in the background
  import("../pages/admin/RoleManagement");
  import("./PermissionMatrix");
  import("./RoleAnalyticsDashboard");
};

export default {
  LazyRoleManagementPage,
  LazyPermissionMatrix,
  LazyRoleAnalyticsDashboard,
  LazyBulkPermissionUpdates,
  LazyAuditReportGenerator,
  preloadRoleManagementComponents,
  useComponentPerformance,
};
