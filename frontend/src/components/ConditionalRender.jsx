import { usePermissions } from "../hooks/usePermissions";

/**
 * ConditionalRender component for element-level access control
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render if permission is granted
 * @param {string|Array<string>} props.permission - Permission(s) required
 * @param {React.ReactNode} props.fallback - Content to render if permission is denied
 * @param {boolean} props.requireAll - If true, all permissions must be granted (default: false)
 * @param {string} props.resource - Resource name for permission checking
 * @param {string} props.action - Action name for permission checking
 * @param {boolean} props.invert - If true, render children when permission is NOT granted
 */
export default function ConditionalRender({
  children,
  permission,
  fallback = null,
  requireAll = false,
  resource,
  action,
  invert = false,
}) {
  const { hasPerm, hasAllPerms, hasAnyPerm, loading, getAccessLevel } =
    usePermissions();

  // Don't render anything while loading
  if (loading) {
    return null;
  }

  // Build permission key from resource and action if provided
  let permissionToCheck = permission;
  if (resource && action && !permission) {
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

  // Apply invert logic
  const shouldRender = invert ? !hasAccess : hasAccess;

  return shouldRender ? children : fallback;
}

/**
 * PermissionGate component for complex permission logic
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render if conditions are met
 * @param {Function} props.condition - Custom condition function that receives permissions object
 * @param {React.ReactNode} props.fallback - Content to render if conditions are not met
 */
export function PermissionGate({ children, condition, fallback = null }) {
  const permissions = usePermissions();

  if (permissions.loading) {
    return null;
  }

  const shouldRender = condition ? condition(permissions) : false;
  return shouldRender ? children : fallback;
}

/**
 * RoleGate component for role-based rendering
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render if role matches
 * @param {string|Array<string>} props.roles - Required role(s)
 * @param {React.ReactNode} props.fallback - Content to render if role doesn't match
 * @param {boolean} props.requireAll - If true, user must have all specified roles
 */
export function RoleGate({
  children,
  roles,
  fallback = null,
  requireAll = false,
}) {
  const { userRole, loading } = usePermissions();

  if (loading) {
    return null;
  }

  const rolesToCheck = Array.isArray(roles) ? roles : [roles];
  const hasRole = requireAll
    ? rolesToCheck.every((role) => userRole === role)
    : rolesToCheck.includes(userRole);

  return hasRole ? children : fallback;
}

/**
 * AccessLevelGate component for access level-based rendering
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render if access level is sufficient
 * @param {string} props.resource - Resource to check access level for
 * @param {string|Array<string>} props.minLevel - Minimum access level required ('self', 'team', 'all')
 * @param {React.ReactNode} props.fallback - Content to render if access level is insufficient
 */
export function AccessLevelGate({
  children,
  resource,
  minLevel,
  fallback = null,
}) {
  const { getAccessLevel, loading } = usePermissions();

  if (loading) {
    return null;
  }

  const currentLevel = getAccessLevel(resource);
  const levels = ["none", "self", "team", "all"];
  const currentLevelIndex = levels.indexOf(currentLevel);

  const requiredLevels = Array.isArray(minLevel) ? minLevel : [minLevel];
  const hasRequiredLevel = requiredLevels.some((level) => {
    const requiredIndex = levels.indexOf(level);
    return currentLevelIndex >= requiredIndex;
  });

  return hasRequiredLevel ? children : fallback;
}
export { ConditionalRender };
