# Design Document

## Overview

This design document outlines the implementation of a comprehensive role-based access control (RBAC) system for Agency Pro. The system builds upon the existing Node.js/Express backend and React frontend architecture, enhancing the current permission system to support granular access control across all modules with three-tier access levels (All, Team, Self) and four default roles (Admin, Manager, Employee, Client).

The design leverages the existing MongoDB database, authentication middleware, and React context system while adding new components for role management, permission enforcement, and dynamic UI rendering based on user permissions.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend (React)"
        A[Auth Context] --> B[Permission Hook]
        B --> C[Role-Based Components]
        C --> D[Dynamic Navigation]
        C --> E[Conditional Rendering]
        F[Role Management UI] --> B
    end

    subgraph "Backend (Node.js/Express)"
        G[Auth Middleware] --> H[Permission Middleware]
        H --> I[Role Controller]
        I --> J[Permission Service]
        J --> K[Scope Builder]
    end

    subgraph "Database (MongoDB)"
        L[User Collection]
        M[Role Collection]
        N[Department Collection]
        O[Audit Log Collection]
    end

    A --> G
    I --> L
    I --> M
    J --> N
    K --> O
```

### System Components

1. **Authentication Layer**: Enhanced existing auth middleware with role validation
2. **Permission Layer**: New middleware for granular permission checking
3. **Role Management**: New controllers and services for role CRUD operations
4. **Scope Resolution**: Dynamic query building based on user access levels
5. **Frontend Integration**: Enhanced React hooks and components for role-based UI
6. **Audit System**: Logging and tracking of role changes and access attempts

## Components and Interfaces

### Backend Components

#### 1. Enhanced Permission Middleware (`/backend/src/middleware/permissions.js`)

**Current State**: Basic permission matrix with hardcoded roles
**Enhancement**: Dynamic role loading from database with fallback to defaults

```javascript
// Enhanced permission resolution
const getUserPermissions = async (role) => {
  // 1. Load base permissions from memory
  const base = PERMISSIONS[role] || {};

  // 2. Override with database-stored custom permissions
  const roleDoc = await Role.findOne({ name: role }).select("permissions");
  if (roleDoc) {
    const fromDb = mapToObject(roleDoc.permissions);
    return { ...base, ...fromDb };
  }

  return base;
};
```

#### 2. New Role Management Controller (`/backend/src/controllers/roles.controller.js`)

```javascript
// Core role management operations
class RoleController {
  // GET /api/roles - List all roles with metadata
  async getRoles(req, res) {}

  // POST /api/roles - Create custom role
  async createRole(req, res) {}

  // PUT /api/roles/:name - Update role permissions
  async updateRole(req, res) {}

  // DELETE /api/roles/:name - Delete custom role
  async deleteRole(req, res) {}

  // GET /api/roles/:name/permissions - Get role permissions
  async getRolePermissions(req, res) {}

  // POST /api/roles/:name/reset - Reset role to defaults
  async resetRole(req, res) {}
}
```

#### 3. Enhanced User Controller (`/backend/src/controllers/users.controller.js`)

**Enhancements**:

- Role assignment validation
- Department management integration
- Reporting manager assignment
- Password management for new users

#### 4. New Audit Service (`/backend/src/services/audit.service.js`)

```javascript
class AuditService {
  // Log role changes
  async logRoleChange(userId, oldRole, newRole, changedBy) {}

  // Log permission changes
  async logPermissionChange(roleName, changes, changedBy) {}

  // Log access attempts
  async logAccessAttempt(userId, resource, permission, granted) {}

  // Get audit trail
  async getAuditTrail(filters) {}
}
```

### Frontend Components

#### 1. Enhanced Permission Hook (`/frontend/src/hooks/usePermissions.js`)

**Current State**: Basic role-based permissions with legacy fallback
**Enhancement**: Server-side permission resolution with caching

```javascript
export function usePermissions() {
  const [serverPerms, setServerPerms] = useState(null);
  const [roleMetadata, setRoleMetadata] = useState(null);

  // Enhanced permission checking with aliases
  const hasPerm = (key) => {
    if (hasServerFlag(key)) return true;
    const aliases = [...expandViewAlias(key), ...expandSpecialAliases(key)];
    return aliases.some((k) => hasServerFlag(k));
  };

  // New: Check multiple permissions
  const hasAllPerms = (keys) => keys.every((k) => hasPerm(k));
  const hasAnyPerm = (keys) => keys.some((k) => hasPerm(k));

  // New: Get available actions for a resource
  const getAvailableActions = (resource) => {
    const actions = [];
    if (hasPerm(`${resource}-add`)) actions.push("add");
    if (hasPerm(`${resource}-edit`)) actions.push("edit");
    if (hasPerm(`${resource}-delete`)) actions.push("delete");
    if (hasPerm(`${resource}-export`)) actions.push("export");
    return actions;
  };
}
```

#### 2. New Role Management Components

**RoleManagementPage** (`/frontend/src/pages/admin/RoleManagement.jsx`)

- Role listing with permission matrix
- Create/Edit role modals
- Permission toggle interface
- Role deletion with confirmation

**PermissionMatrix** (`/frontend/src/components/PermissionMatrix.jsx`)

- Visual permission grid
- Color-coded access levels
- Interactive permission toggles

**RoleSelector** (`/frontend/src/components/RoleSelector.jsx`)

- Role switching interface
- Visual role indicators
- Permission summary display

#### 3. Enhanced Navigation Component (`/frontend/src/components/TopNav.jsx`)

**Enhancements**:

- Dynamic menu rendering based on permissions
- Role indicator in header
- Notification bell with permission-based filtering
- Quick role switching (for admins)

#### 4. New Access Control Components

**ProtectedRoute** (`/frontend/src/components/ProtectedRoute.jsx`)

```javascript
function ProtectedRoute({ children, requiredPermission, fallback }) {
  const { hasPerm } = usePermissions();

  if (!hasPerm(requiredPermission)) {
    return fallback || <AccessDenied />;
  }

  return children;
}
```

**ConditionalRender** (`/frontend/src/components/ConditionalRender.jsx`)

```javascript
function ConditionalRender({ permission, children, fallback }) {
  const { hasPerm } = usePermissions();
  return hasPerm(permission) ? children : fallback || null;
}
```

## Data Models

### Enhanced User Model

```javascript
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    role: { type: String, required: true, default: "employee" }, // Dynamic roles
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    reportingManagers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false }, // New field
    lastLogin: { type: Date }, // New field
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // New field
  },
  { timestamps: true }
);
```

### Enhanced Role Model

```javascript
const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    displayName: { type: String, required: true }, // New field
    description: { type: String }, // New field
    color: { type: String, default: "blue" }, // New field for UI
    isCustom: { type: Boolean, default: true }, // New field
    isActive: { type: Boolean, default: true }, // New field
    permissions: {
      type: Map,
      of: Boolean,
      default: {},
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // New field
  },
  { timestamps: true }
);
```

### New Department Model

```javascript
const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
```

### New Audit Log Model

```javascript
const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true }, // 'role_change', 'permission_update', 'access_attempt'
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    roleName: { type: String },
    resource: { type: String },
    permission: { type: String },
    oldValue: { type: mongoose.Schema.Types.Mixed },
    newValue: { type: mongoose.Schema.Types.Mixed },
    granted: { type: Boolean },
    ipAddress: { type: String },
    userAgent: { type: String },
    details: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);
```

## Error Handling

### Backend Error Handling

1. **Permission Denied Errors**

   - Standardized 403 responses with detailed error messages
   - Logging of unauthorized access attempts
   - Rate limiting for repeated violations

2. **Role Management Errors**

   - Validation errors for role creation/updates
   - Conflict resolution for duplicate role names
   - Cascade handling for role deletions

3. **Data Scope Errors**
   - Invalid scope level handling
   - Team assignment validation
   - Client association verification

### Frontend Error Handling

1. **Permission Loading Errors**

   - Graceful fallback to cached permissions
   - Retry mechanisms for network failures
   - User-friendly error messages

2. **Role Management UI Errors**
   - Form validation with real-time feedback
   - Confirmation dialogs for destructive actions
   - Optimistic updates with rollback capability

## Testing Strategy

### Backend Testing

1. **Unit Tests**

   - Permission middleware functionality
   - Role CRUD operations
   - Scope query building
   - Audit logging

2. **Integration Tests**

   - End-to-end permission flows
   - Role assignment workflows
   - Database consistency checks
   - API endpoint security

3. **Security Tests**
   - Permission bypass attempts
   - Role escalation prevention
   - Data leakage prevention
   - Audit trail integrity

### Frontend Testing

1. **Component Tests**

   - Permission-based rendering
   - Role management interfaces
   - Navigation menu generation
   - Form validation

2. **Hook Tests**

   - Permission resolution logic
   - Cache invalidation
   - Error handling
   - State management

3. **E2E Tests**
   - Complete user workflows
   - Role switching scenarios
   - Permission enforcement
   - UI responsiveness

### Test Data Setup

```javascript
// Test role configurations
const testRoles = {
  "test-admin": {
    /* full permissions */
  },
  "test-manager": {
    /* team permissions */
  },
  "test-employee": {
    /* self permissions */
  },
  "test-client": {
    /* project permissions */
  },
  "test-custom": {
    /* mixed permissions */
  },
};

// Test user scenarios
const testUsers = [
  { role: "test-admin", department: "management" },
  { role: "test-manager", department: "development", team: ["emp1", "emp2"] },
  { role: "test-employee", department: "development", manager: "mgr1" },
  { role: "test-client", client: "client1" },
];
```

## Implementation Phases

### Phase 1: Core Infrastructure (Week 1-2)

- Enhanced permission middleware
- Role model and controller
- Basic CRUD operations
- Database migrations

### Phase 2: Frontend Integration (Week 2-3)

- Enhanced permission hooks
- Role management UI
- Dynamic navigation
- Access control components

### Phase 3: Advanced Features (Week 3-4)

- Department management
- Audit logging
- Advanced filtering
- Bulk operations

### Phase 4: Testing & Polish (Week 4-5)

- Comprehensive testing
- Performance optimization
- UI/UX refinements
- Documentation

### Phase 5: Deployment & Monitoring (Week 5-6)

- Production deployment
- Monitoring setup
- User training
- Feedback collection

## Security Considerations

1. **Permission Validation**

   - Server-side enforcement for all operations
   - Client-side validation for UX only
   - Regular permission cache invalidation

2. **Role Protection**

   - Admin role cannot be deleted or demoted
   - System roles have protected base permissions
   - Custom role modifications are audited

3. **Data Access Control**

   - Query-level filtering based on scope
   - Sensitive data masking for unauthorized users
   - Client data isolation

4. **Audit Trail**
   - Immutable audit logs
   - Comprehensive activity tracking
   - Regular security reviews

## Performance Considerations

1. **Permission Caching**

   - Redis-based permission cache
   - Intelligent cache invalidation
   - Fallback to database queries

2. **Query Optimization**

   - Indexed permission lookups
   - Efficient scope query building
   - Pagination for large datasets

3. **Frontend Optimization**

   - Lazy loading of role management UI
   - Memoized permission calculations
   - Optimistic UI updates

4. **Database Performance**
   - Proper indexing strategy
   - Query optimization
   - Connection pooling
