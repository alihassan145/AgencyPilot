// Permission-based component exports
export { default as ProtectedRoute } from "../ProtectedRoute";
export {
  default as ConditionalRender,
  PermissionGate,
  RoleGate,
  AccessLevelGate,
} from "../ConditionalRender";
export { default as AccessDenied } from "../AccessDenied";

// Permission UI components
export {
  default as PermissionIndicator,
  RoleBadge,
  AccessLevelIndicator,
  PermissionMatrix,
} from "../PermissionIndicator";
export {
  default as PermissionButton,
  PermissionIconButton,
  PermissionLink,
  PermissionDropdown,
} from "../PermissionButton";

// Permission utilities
export * from "../../utils/permissionUtils";
