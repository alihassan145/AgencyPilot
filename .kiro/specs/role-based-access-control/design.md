# Design Document

## Overview

This design document outlines the implementation of a comprehensive role-based access control (RBAC) system for Agency Pro. The system builds upon the existing Node.js/Express backend and React frontend architecture, enhancing the current permission system to support granular access control across all modules with three-tier access levels (All, Team, Self) and four default roles (Admin, Manager, Employee, Client).

The design addresses specific system issues including client management improvements, task management enhancements, team management with proper role assignment, comprehensive attendance tracking, leave management, payroll calculations with flexible parameters, reporting capabilities, notification system optimization, leads management, WhatsApp integration, and password management security.

The design leverages the existing MongoDB database, authentication middleware, and React context system while adding new components for role management, permission enforcement, dynamic UI rendering based on user permissions, and integration with external services like WhatsApp for notifications.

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

- Role assignment validation with prevention of automatic Employee assignment
- Department management integration with CRUD operations
- Multiple reporting manager assignment capability
- Password management for new users with forced password change on first login
- Proper "Reporting To" dropdown logic (only for Employee and Manager roles)

````javascript
class UserController {
  // Enhanced user creation with proper role assignment
  async createUser(req, res) {
    const { role, reportingManagers, initialPassword } = req.body;

    // Validate role assignment doesn't auto-default to Employee
    if (!role || !['admin', 'manager', 'employee', 'client'].includes(role)) {
      return res.status(400).json({ error: 'Valid role required' });
    }

    // Set mustChangePassword flag for new users
    const userData = {
      ...req.body,
      password: await bcrypt.hash(initialPassword, 10),
      mustChangePassword: true,
      reportingManagers: role !== 'admin' ? reportingManagers : undefined
    };
  }

  // Enhanced role update functionality
  async updateUserRole(req, res) {
    // Ensure role changes are properly saved and applied
    // Prevent automatic reassignment to Employee role
  }
}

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

#### 5. New WhatsApp Integration Service (`/backend/src/services/whatsapp.service.js`)

```javascript
class WhatsAppService {
  // Send task completion notification
  async sendTaskCompletionNotification(taskId, groupUrl) {}

  // Configure WhatsApp group settings
  async configureGroupSettings(groupUrl, adminId) {}

  // Validate WhatsApp group URL
  async validateGroupUrl(url) {}
}
```

#### 6. Enhanced Client Controller (`/backend/src/controllers/clients.controller.js`)

**Enhancements**:

- Start Date and Expiry Date management
- Confirmation popup for deletions
- Date range filtering capabilities
- Plan-based filtering instead of Description

```javascript
class ClientController {
  // Enhanced client creation with proper date handling
  async createClient(req, res) {
    const { startDate, expiryDate, plan } = req.body;

    if (!startDate || !expiryDate) {
      return res.status(400).json({ error: 'Both Start Date and Expiry Date required' });
    }
  }

  // Enhanced filtering with date ranges and plan types
  async getClients(req, res) {
    const { startDateFrom, startDateTo, expiryDateFrom, expiryDateTo, plan } = req.query;
    // Build filter query with date ranges and plan filtering
  }

  // Safe delete with confirmation tracking
  async deleteClient(req, res) {
    // Implementation will require frontend confirmation
    // Backend validates deletion permissions
  }
}
```

#### 7. Enhanced Task Controller (`/backend/src/controllers/tasks.controller.js`)

**Enhancements**:

- Edit task functionality
- Drag-and-drop status updates
- Task summary calculations
- WhatsApp notification integration

```javascript
class TaskController {
  // New edit task functionality
  async updateTask(req, res) {
    // Allow modification of task details, assignee, deadline, status
    // Maintain audit trail of changes
  }

  // Enhanced status update with drag-and-drop support
  async updateTaskStatus(req, res) {
    const { taskId, newStatus, triggerWhatsApp } = req.body;

    // Update task status
    // Trigger WhatsApp notification if requested and task completed
    if (newStatus === 'completed' && triggerWhatsApp) {
      await this.whatsAppService.sendTaskCompletionNotification(taskId);
    }
  }

  // New task summary endpoint
  async getTaskSummary(req, res) {
    // Return total, pending, and completed task counts
    // Filter by user permissions (All/Team/Self)
  }
}
```

#### 8. Enhanced Payroll Service (`/backend/src/services/payroll.service.js`)

```javascript
class PayrollService {
  // Enhanced payroll calculation with flexible parameters
  async calculatePayroll(userId, month, year) {
    const config = await this.getPayrollConfig(userId);

    // Support both summary method and time tracking method
    // Apply late penalties (per minute/hour/day)
    // Apply overtime bonuses (optional, manager approval required)
    // Apply tax deduction for salaries > 12000
    // Handle leave deductions (single/double based on notice)
  }

  // Configure payroll parameters
  async configurePayrollSettings(settings) {
    // Late penalty rates (per minute/hour/day)
    // Overtime rates (per minute/hour/day)
    // Tax thresholds and rates
    // Leave deduction policies
  }
}
````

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

#### 5. Enhanced Client Management Components

**ClientManagement** (`/frontend/src/pages/admin/ClientManagement.jsx`)

**Enhancements**:

- Start Date and Expiry Date fields in client forms
- Confirmation dialog for client deletion
- Date range filters for client listing
- Plan-based filtering instead of Description
- Color-coded plan status indicators

**ClientForm** (`/frontend/src/components/ClientForm.jsx`)

```javascript
function ClientForm({ client, onSave, onCancel }) {
  // Enhanced form with Start Date and Expiry Date validation
  // Plan selection dropdown
  // Proper form validation and error handling
}
```

#### 6. Enhanced Task Management Components

**TaskManagement** (`/frontend/src/pages/admin/TaskManagement.jsx`)

**Enhancements**:

- Edit task functionality with modal/form
- Drag-and-drop between status columns
- Task summary display (total, pending, completed)
- WhatsApp notification button for completed tasks

**TaskBoard** (`/frontend/src/components/TaskBoard.jsx`)

```javascript
function TaskBoard() {
  // Drag-and-drop functionality using react-beautiful-dnd
  // Status columns: To Do, In Progress, Completed
  // Task cards with edit options
  // WhatsApp notification integration
}
```

**TaskSummary** (`/frontend/src/components/TaskSummary.jsx`)

```javascript
function TaskSummary() {
  // Display total tasks, pending tasks, completed tasks
  // Role-based data filtering (All/Team/Self)
  // Real-time updates when tasks change
}
```

#### 7. Enhanced Calendar Components

**Calendar** (`/frontend/src/pages/Calendar.jsx`)

**Enhancements**:

- Grid View and List View toggle
- Functional "Today" button navigation
- "Add Task" button with modal form
- Task color coding by status
- View state persistence

#### 8. Enhanced Attendance Components

**AttendanceManagement** (`/frontend/src/pages/admin/AttendanceManagement.jsx`)

**Enhancements**:

- Comprehensive attendance summary display
- Check-In/Check-Out buttons in header
- Detailed working hours (daily/monthly)
- Late/timely attendance counts
- "More Detail" link to Payout Summary
- Color-coded attendance status

**AttendanceSummary** (`/frontend/src/components/AttendanceSummary.jsx`)

```javascript
function AttendanceSummary({ userId }) {
  // Total working hours (daily + monthly)
  // Late attendance count, timely attendance count
  // Half-days tracking
  // Login/logout history
  // Color coding: Green (75%+), Yellow (50-75%), Red (<50%)
}
```

#### 9. Enhanced Leave Management Components

**LeaveManagement** (`/frontend/src/pages/admin/LeaveManagement.jsx`)

**Enhancements**:

- Leave request approval/rejection interface
- Leave summary dashboard
- Employees on leave vs present display
- Pending/approved/rejected request tracking

#### 10. Enhanced Payroll Components

**PayrollManagement** (`/frontend/src/pages/admin/PayrollManagement.jsx`)

**Enhancements**:

- Summary method and time tracking method support
- Payroll configuration interface
- Late penalty and overtime rate settings
- Tax calculation display
- Leave deduction policy management

#### 11. New Leads Management Components

**LeadsManagement** (`/frontend/src/pages/admin/LeadsManagement.jsx`)

```javascript
function LeadsManagement() {
  // Add new leads functionality
  // Lead assignment to team members
  // Status tracking (New, Contacted, In Progress, Converted, Lost)
  // Follow-up reminders
  // Filtering by client, employee, date range
}
```

#### 12. Enhanced Notification Components

**NotificationBell** (`/frontend/src/components/NotificationBell.jsx`)

```javascript
function NotificationBell() {
  // Bell icon in top navigation bar
  // Real-time notification count
  // Click-through to notification history
  // Role-based notification filtering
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
    reportingManagers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // Multiple managers
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false }, // Force password change on first login
    lastLogin: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    whatsappNumber: { type: String }, // For WhatsApp notifications
    attendanceSettings: {
      autoCheckIn: { type: Boolean, default: true },
      autoCheckOut: { type: Boolean, default: true },
      graceMinutes: { type: Number, default: 15 },
    },
  },
  { timestamps: true }
);
```

### Enhanced Client Model

```javascript
const clientSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    mobile: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String },
    plan: { type: String, required: true }, // Plan type for filtering
    startDate: { type: Date, required: true }, // New required field
    expiryDate: { type: Date, required: true }, // Enhanced from optional
    price: { type: Number }, // Admin-only visible
    status: {
      type: String,
      enum: ["active", "expired", "suspended"],
      default: "active",
    },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
```

### Enhanced Task Model

```javascript
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    dueDate: { type: Date },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["todo", "inprogress", "completed"],
      default: "todo",
    },
    whatsappNotified: { type: Boolean, default: false }, // Track WhatsApp notifications
    statusHistory: [
      {
        // Audit trail for drag-and-drop changes
        status: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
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

### New Lead Model

```javascript
const leadSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    contactPerson: { type: String, required: true, trim: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    source: { type: String }, // How lead was acquired
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["new", "contacted", "inprogress", "converted", "lost"],
      default: "new",
    },
    followUpDate: { type: Date },
    notes: [
      {
        content: String,
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    convertedToClient: { type: mongoose.Schema.Types.ObjectId, ref: "Client" },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
```

### New Payroll Configuration Model

```javascript
const payrollConfigSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    baseSalary: { type: Number, required: true },
    calculationMethod: {
      type: String,
      enum: ["summary", "timetracking"],
      default: "summary",
    },

    // Late penalty configuration
    latePenalty: {
      enabled: { type: Boolean, default: true },
      perMinute: { type: Number, default: 0 },
      perHour: { type: Number, default: 0 },
      perDay: { type: Number, default: 0 },
    },

    // Overtime configuration
    overtime: {
      enabled: { type: Boolean, default: false },
      requiresApproval: { type: Boolean, default: true },
      perMinute: { type: Number, default: 0 },
      perHour: { type: Number, default: 0 },
      perDay: { type: Number, default: 0 },
    },

    // Tax configuration
    tax: {
      threshold: { type: Number, default: 12000 },
      amount: { type: Number, default: 200 },
    },

    // Leave deduction policy
    leavePolicy: {
      approvedLeave: { type: String, default: "paid" },
      unapprovedLeave: { type: String, default: "single_deduction" },
      noNoticeLeave: { type: String, default: "double_deduction" },
    },

    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
```

### New WhatsApp Configuration Model

```javascript
const whatsappConfigSchema = new mongoose.Schema(
  {
    groupName: { type: String, required: true },
    groupUrl: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    notificationTypes: [
      {
        type: String,
        enum: [
          "task_completion",
          "leave_request",
          "attendance_alert",
          "report_submission",
        ],
      },
    ],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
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

## UI/UX Design Specifications

### Navigation and Layout

1. **Top Navigation Bar**

   - Notification bell icon (removed from sidebar)
   - Check-In/Check-Out buttons for attendance
   - User role indicator
   - Access Control menu item for authorized users

2. **Sidebar Navigation**

   - Dynamic menu items based on user permissions
   - Removed Notifications from sidebar menu
   - Added Leads Management menu item
   - Role-based menu visibility

3. **Dashboard Layout**
   - Overview cards: Total Clients, Active Tasks, Present Today, Completed Tasks
   - Progress charts for task status visualization
   - Recent activity feed
   - Today's attendance summary
   - Role-based data scoping (Admin: all data, Manager: team data, Employee: personal data)

### Form and Input Enhancements

1. **Client Management Forms**

   - Start Date and Expiry Date fields (both required)
   - Plan selection dropdown (replaces Description filter)
   - Confirmation dialog for client deletion
   - Date range filters for reporting

2. **Task Management Interface**

   - Edit task modal/form for existing tasks
   - Drag-and-drop between status columns (To Do → In Progress → Completed)
   - Task summary display (total, pending, completed counts)
   - WhatsApp notification button for completed tasks

3. **Team Management Forms**

   - "Reporting To" dropdown only for Employee and Manager roles
   - Multiple manager selection capability
   - Department management within Team module (not separate menu)
   - Initial password setting field
   - Role assignment persistence (prevent auto-assignment to Employee)

4. **Calendar Interface**
   - Grid View and List View toggle buttons
   - Functional "Today" button (jumps to current date)
   - "Add Task" button opens modal form
   - Task color coding by status

### Color Coding and Visual Indicators

1. **Attendance Status Colors**

   - Green: 75%+ timely attendance
   - Yellow: 50-75% attendance
   - Red: Below 50% attendance (job suspension risk)

2. **Client Plan Status**

   - Active plans: Green indicator
   - Expiring soon: Yellow indicator
   - Expired plans: Red indicator

3. **Task Status Colors**
   - To Do: Blue
   - In Progress: Orange
   - Completed: Green

### Confirmation Dialogs and Safety Features

1. **Deletion Confirmations**

   - Client deletion: "Are you sure you want to delete this client? This action cannot be undone."
   - Role deletion: "Deleting this role will reassign affected users. Continue?"
   - Task deletion: Standard confirmation with task details

2. **Password Security**
   - Force password change on first login
   - Password strength indicators
   - Admin password reset capabilities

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
   - Drag-and-drop performance optimization

4. **Database Performance**

   - Proper indexing strategy
   - Query optimization
   - Connection pooling
   - Efficient date range queries for client filtering

5. **Real-time Features**
   - WebSocket connections for notifications
   - Efficient WhatsApp API integration
   - Optimized attendance tracking
