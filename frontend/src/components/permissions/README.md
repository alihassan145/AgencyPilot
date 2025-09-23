# Permission-Based Component Rendering System

This system provides a comprehensive set of components and utilities for implementing permission-based access control in the frontend application.

## Core Components

### ProtectedRoute

Route-level access control component that protects entire pages or sections.

```jsx
import { ProtectedRoute } from './components/permissions';

// Basic usage with permission
<ProtectedRoute permission="users-view">
  <UsersPage />
</ProtectedRoute>

// With resource and action
<ProtectedRoute resource="users" action="edit">
  <EditUserForm />
</ProtectedRoute>

// With multiple permissions (any)
<ProtectedRoute permission={['users-view', 'users-edit']}>
  <UsersSection />
</ProtectedRoute>

// With multiple permissions (all required)
<ProtectedRoute permission={['users-view', 'users-edit']} requireAll>
  <AdvancedUsersSection />
</ProtectedRoute>

// With custom fallback
<ProtectedRoute
  permission="admin-feature"
  fallback={<div>Access Denied</div>}
>
  <AdminPanel />
</ProtectedRoute>
```

### ConditionalRender

Element-level access control for showing/hiding UI elements.

```jsx
import { ConditionalRender } from './components/permissions';

// Basic usage
<ConditionalRender permission="users-edit">
  <EditButton />
</ConditionalRender>

// With fallback content
<ConditionalRender
  permission="users-delete"
  fallback={<span>Delete not available</span>}
>
  <DeleteButton />
</ConditionalRender>

// Inverted logic (show when permission is NOT granted)
<ConditionalRender permission="admin-feature" invert>
  <UpgradePrompt />
</ConditionalRender>

// With resource and action
<ConditionalRender resource="tasks" action="create">
  <CreateTaskButton />
</ConditionalRender>
```

### Permission Gates

#### PermissionGate

For complex permission logic using custom conditions.

```jsx
import { PermissionGate } from "./components/permissions";

<PermissionGate
  condition={({ hasPerm, userRole, hasAllPerms }) =>
    hasPerm("users-edit") && (userRole === "admin" || userRole === "manager")
  }
>
  <AdvancedUserControls />
</PermissionGate>;
```

#### RoleGate

For role-based rendering.

```jsx
import { RoleGate } from './components/permissions';

// Single role
<RoleGate roles="admin">
  <AdminControls />
</RoleGate>

// Multiple roles (any)
<RoleGate roles={['admin', 'manager']}>
  <ManagementControls />
</RoleGate>

// Multiple roles (all required)
<RoleGate roles={['admin', 'superuser']} requireAll>
  <SuperAdminControls />
</RoleGate>
```

#### AccessLevelGate

For access level-based rendering.

```jsx
import { AccessLevelGate } from './components/permissions';

<AccessLevelGate resource="users" minLevel="team">
  <TeamUsersList />
</AccessLevelGate>

<AccessLevelGate resource="reports" minLevel={['team', 'all']}>
  <ReportsSection />
</AccessLevelGate>
```

## UI Components

### PermissionButton

Buttons that show/hide based on permissions.

```jsx
import { PermissionButton } from './components/permissions';

<PermissionButton
  permission="users-create"
  onClick={handleCreateUser}
  variant="primary"
>
  Create User
</PermissionButton>

<PermissionButton
  resource="tasks"
  action="delete"
  onClick={handleDelete}
  variant="danger"
  size="sm"
>
  Delete
</PermissionButton>
```

### PermissionIconButton

Icon-only buttons with permission control.

```jsx
import { PermissionIconButton } from "./components/permissions";

<PermissionIconButton
  permission="users-edit"
  onClick={handleEdit}
  icon="✏️"
  tooltip="Edit User"
  variant="secondary"
/>;
```

### PermissionLink

Links that show/hide based on permissions.

```jsx
import { PermissionLink } from './components/permissions';

<PermissionLink
  permission="reports-view"
  to="/reports"
>
  View Reports
</PermissionLink>

<PermissionLink
  role="admin"
  to="/admin"
  external
>
  Admin Panel
</PermissionLink>
```

### PermissionDropdown

Dropdown menus with permission-based items.

```jsx
import { PermissionDropdown } from "./components/permissions";

const dropdownItems = [
  {
    label: "Edit",
    permission: "users-edit",
    icon: "✏️",
    onClick: handleEdit,
  },
  {
    label: "Delete",
    permission: "users-delete",
    icon: "🗑️",
    onClick: handleDelete,
  },
  {
    label: "Admin Settings",
    role: "admin",
    icon: "⚙️",
    onClick: handleAdminSettings,
  },
];

<PermissionDropdown
  trigger={<button>Actions ▼</button>}
  items={dropdownItems}
/>;
```

## Indicator Components

### PermissionIndicator

Shows visual permission status.

```jsx
import { PermissionIndicator } from './components/permissions';

<PermissionIndicator permission="users-edit" />
<PermissionIndicator permission="users-delete" size="sm" showText={false} />
```

### RoleBadge

Displays role information with styling.

```jsx
import { RoleBadge } from './components/permissions';

<RoleBadge role="admin" />
<RoleBadge role="manager" size="lg" showIcon={false} />
```

### AccessLevelIndicator

Shows access level for resources.

```jsx
import { AccessLevelIndicator } from './components/permissions';

<AccessLevelIndicator resource="users" />
<AccessLevelIndicator resource="reports" />
```

### PermissionMatrix

Displays a grid of permissions.

```jsx
import { PermissionMatrix } from "./components/permissions";

<PermissionMatrix permissions={userPermissions} />;
```

## Utility Functions

### getCRUDPermissions

Get CRUD permissions for a resource.

```jsx
import { getCRUDPermissions } from "./utils/permissionUtils";

const permissions = usePermissions();
const userCRUD = getCRUDPermissions(permissions, "users");

// Returns: { canView, canCreate, canEdit, canDelete, canExport, canApprove, ... }
```

### getResourceAccessLevel

Get the highest access level for a resource.

```jsx
import { getResourceAccessLevel } from "./utils/permissionUtils";

const accessLevel = getResourceAccessLevel(permissions, "users");
// Returns: 'all', 'team', 'self', or 'none'
```

### filterDataByAccessLevel

Filter data based on user's access level.

```jsx
import { filterDataByAccessLevel } from "./utils/permissionUtils";

const filteredUsers = filterDataByAccessLevel(
  allUsers,
  permissions,
  "users",
  currentUser
);
```

### canAccessRecord

Check if user can access a specific record.

```jsx
import { canAccessRecord } from "./utils/permissionUtils";

const canEdit = canAccessRecord(
  userRecord,
  permissions,
  "users",
  currentUser,
  "edit"
);
```

## Best Practices

### 1. Use Appropriate Components

- Use `ProtectedRoute` for page-level protection
- Use `ConditionalRender` for element-level show/hide
- Use `PermissionButton` instead of wrapping buttons in `ConditionalRender`

### 2. Permission Naming Convention

Follow the pattern: `{resource}-{action}-{scope}`

- `users-view-all` - View all users
- `users-edit-team` - Edit team users
- `tasks-create` - Create tasks
- `reports-export` - Export reports

### 3. Fallback Content

Always provide meaningful fallback content for better UX:

```jsx
<ConditionalRender
  permission="advanced-feature"
  fallback={
    <div className="text-gray-500">
      This feature requires additional permissions.
      <a href="/contact">Contact admin</a>
    </div>
  }
>
  <AdvancedFeature />
</ConditionalRender>
```

### 4. Loading States

Handle loading states appropriately:

```jsx
const { loading } = usePermissions();

if (loading) {
  return <LoadingSpinner />;
}
```

### 5. Error Boundaries

Wrap permission-sensitive areas in error boundaries to handle permission loading failures gracefully.

## Examples

See `frontend/src/components/examples/PermissionExamples.jsx` for comprehensive usage examples of all components and patterns.

## Integration with Existing Code

### Navigation

```jsx
import { getNavigationItems } from "./utils/permissionUtils";

const NavigationMenu = () => {
  const permissions = usePermissions();
  const navItems = getNavigationItems(permissions);

  return (
    <nav>
      {navItems.map((item) => (
        <ConditionalRender key={item.path} permission={item.permission}>
          <NavLink to={item.path}>{item.name}</NavLink>
        </ConditionalRender>
      ))}
    </nav>
  );
};
```

### Data Tables

```jsx
import {
  getPermissionBasedColumns,
  filterDataByAccessLevel,
} from "./utils/permissionUtils";

const UserTable = () => {
  const permissions = usePermissions();
  const { user } = useAuth();

  const allColumns = [
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "salary", label: "Salary", permission: "payroll-view" },
    {
      key: "actions",
      label: "Actions",
      permission: ["users-edit", "users-delete"],
    },
  ];

  const visibleColumns = getPermissionBasedColumns(
    allColumns,
    permissions,
    "users"
  );
  const filteredUsers = filterDataByAccessLevel(
    allUsers,
    permissions,
    "users",
    user
  );

  return <DataTable columns={visibleColumns} data={filteredUsers} />;
};
```

This system provides a complete solution for implementing fine-grained permission control throughout your React application while maintaining clean, readable code.
