import React from "react";
import {
  ProtectedRoute,
  ConditionalRender,
  PermissionGate,
  RoleGate,
  AccessLevelGate,
  PermissionIndicator,
  RoleBadge,
  AccessLevelIndicator,
  PermissionMatrix,
  PermissionButton,
  PermissionIconButton,
  PermissionLink,
  PermissionDropdown,
} from "../permissions";
import { usePermissions } from "../../hooks/usePermissions";
import { useAuth } from "../../context/AuthContext";

/**
 * Example component demonstrating all permission-based components
 * This is for documentation and testing purposes
 */
const PermissionExamples = () => {
  const permissions = usePermissions();
  const { user } = useAuth();

  const dropdownItems = [
    {
      label: "Edit User",
      permission: "users-edit",
      icon: "✏️",
      onClick: () => console.log("Edit clicked"),
    },
    {
      label: "Delete User",
      permission: "users-delete",
      icon: "🗑️",
      onClick: () => console.log("Delete clicked"),
    },
    {
      label: "View Audit Log",
      role: "admin",
      icon: "📋",
      onClick: () => console.log("Audit clicked"),
    },
  ];

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">
        Permission System Examples
      </h1>

      {/* Basic Permission Checking */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Basic Permission Checking
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">ConditionalRender</h3>
            <ConditionalRender permission="users-view">
              <p className="text-green-600">✅ You can view users</p>
            </ConditionalRender>
            <ConditionalRender permission="users-delete">
              <p className="text-green-600">✅ You can delete users</p>
            </ConditionalRender>
            <ConditionalRender
              permission="admin-only-feature"
              fallback={
                <p className="text-red-600">❌ Admin feature not available</p>
              }
            >
              <p className="text-green-600">✅ Admin feature available</p>
            </ConditionalRender>
          </div>

          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">Role-based Rendering</h3>
            <RoleGate roles={["admin", "manager"]}>
              <p className="text-blue-600">👑 Management features available</p>
            </RoleGate>
            <RoleGate
              roles="admin"
              fallback={<p className="text-gray-600">👤 Regular user view</p>}
            >
              <p className="text-purple-600">🔧 Admin controls available</p>
            </RoleGate>
          </div>
        </div>
      </section>

      {/* Permission Indicators */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Permission Indicators
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">Permission Status</h3>
            <div className="space-y-2">
              <PermissionIndicator permission="users-view" />
              <PermissionIndicator permission="users-edit" />
              <PermissionIndicator permission="users-delete" />
              <PermissionIndicator permission="admin-feature" />
            </div>
          </div>

          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">Role Badge</h3>
            <div className="space-y-2">
              <RoleBadge role={user?.role} />
              <RoleBadge role="admin" size="sm" />
              <RoleBadge role="manager" size="lg" showIcon={false} />
            </div>
          </div>

          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">Access Level</h3>
            <div className="space-y-2">
              <AccessLevelIndicator resource="users" />
              <AccessLevelIndicator resource="clients" />
              <AccessLevelIndicator resource="tasks" />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Components */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Interactive Components
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">Permission Buttons</h3>
            <div className="space-y-2">
              <PermissionButton
                permission="users-add"
                onClick={() => alert("Create user")}
                variant="primary"
              >
                Create User
              </PermissionButton>

              <PermissionButton
                permission="users-edit"
                onClick={() => alert("Edit user")}
                variant="secondary"
              >
                Edit User
              </PermissionButton>

              <PermissionButton
                permission="users-delete"
                onClick={() => alert("Delete user")}
                variant="danger"
              >
                Delete User
              </PermissionButton>

              <PermissionIconButton
                permission="users-export"
                onClick={() => alert("Export users")}
                icon="📊"
                tooltip="Export Users"
                variant="outline"
              />
            </div>
          </div>

          <div className="p-4 border rounded-lg">
            <h3 className="font-medium mb-2">Permission Links & Dropdown</h3>
            <div className="space-y-2">
              <PermissionLink permission="users-view" to="/users">
                View All Users
              </PermissionLink>

              <PermissionLink role="admin" to="/admin/settings">
                Admin Settings
              </PermissionLink>

              <PermissionDropdown
                trigger={
                  <button className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">
                    Actions ▼
                  </button>
                }
                items={dropdownItems}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Advanced Permission Logic */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Advanced Permission Logic
        </h2>

        <div className="p-4 border rounded-lg">
          <h3 className="font-medium mb-2">
            Permission Gate with Custom Logic
          </h3>
          <PermissionGate
            condition={({ hasPerm, userRole }) =>
              hasPerm("users-edit") &&
              (userRole === "admin" || userRole === "manager")
            }
            fallback={
              <p className="text-red-600">
                ❌ Insufficient permissions for user management
              </p>
            }
          >
            <p className="text-green-600">
              ✅ You can manage users with advanced permissions
            </p>
          </PermissionGate>
        </div>

        <div className="p-4 border rounded-lg">
          <h3 className="font-medium mb-2">Access Level Gate</h3>
          <AccessLevelGate
            resource="users"
            minLevel="team"
            fallback={
              <p className="text-yellow-600">
                ⚠️ You can only view your own data
              </p>
            }
          >
            <p className="text-green-600">
              ✅ You can view team or organization data
            </p>
          </AccessLevelGate>
        </div>
      </section>

      {/* Permission Matrix */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Permission Matrix
        </h2>

        <div className="p-4 border rounded-lg">
          <h3 className="font-medium mb-2">Your Current Permissions</h3>
          <PermissionMatrix permissions={permissions.permissions} />
        </div>
      </section>

      {/* Protected Route Example */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Protected Route Example
        </h2>

        <div className="p-4 border rounded-lg">
          <p className="text-gray-600 mb-2">
            This section demonstrates how ProtectedRoute would work:
          </p>

          <ProtectedRoute permission="admin-feature">
            <div className="p-4 bg-purple-100 rounded">
              <h4 className="font-medium text-purple-800">
                Admin Only Section
              </h4>
              <p className="text-purple-600">
                This content is only visible to admins.
              </p>
            </div>
          </ProtectedRoute>

          <ProtectedRoute
            permission="users-view"
            fallback={
              <div className="p-4 bg-red-100 rounded">
                <p className="text-red-600">
                  You don't have permission to view users.
                </p>
              </div>
            }
          >
            <div className="p-4 bg-green-100 rounded">
              <h4 className="font-medium text-green-800">Users Section</h4>
              <p className="text-green-600">You can view the users section.</p>
            </div>
          </ProtectedRoute>
        </div>
      </section>
    </div>
  );
};

export default PermissionExamples;
