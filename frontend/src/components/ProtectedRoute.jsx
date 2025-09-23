import { usePermissions } from "../hooks/usePermissions";
import AccessDenied from "./AccessDenied";

/**
 * ProtectedRoute component for route-level access control
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render if access is granted
 * @param {string|Array<string>} props.requiredPermission - Permission(s) required to access
 * @param {React.ReactNode} props.fallback - Custom fallback component
 * @param {boolean} props.requireAll - If true, all permissions must be granted (default: false)
 * @param {string} props.resource - Resource name for permission checking
 * @param {string} props.action - Action name for permission checking
 */
export default function ProtectedRoute({
  children,
  requiredPermission,
  fallback,
  requireAll = false,
  resource,
  action,
}) {
  const { hasPerm, hasAllPerms, hasAnyPerm, loading, getAccessLevel } =
    usePermissions();

  // Show loading state while permissions are being fetched
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Build permission key from resource and action if provided
  let permissionToCheck = requiredPermission;
  if (resource && action && !requiredPermission) {
    permissionToCheck = `${resource}-${action}`;
  }

  // Check permissions
  let hasAccess = false;

  if (Array.isArray(permissionToCheck)) {
    hasAccess = requireAll
      ? hasAllPerms(permissionToCheck)
      : hasAnyPerm(permissionToCheck);
  } else if (permissionToCheck) {
    hasAccess = hasPerm(permissionToCheck);
  } else if (resource) {
    // Check if user has any access to the resource
    const accessLevel = getAccessLevel(resource);
    hasAccess = accessLevel !== "none";
  }

  if (!hasAccess) {
    return (
      fallback || (
        <AccessDenied
          resource={resource}
          action={action}
          requiredPermission={permissionToCheck}
        />
      )
    );
  }

  return children;
}
