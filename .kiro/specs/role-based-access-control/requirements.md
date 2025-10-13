# Requirements Document

## Introduction

This feature implements a comprehensive role-based access control (RBAC) system for Agency Pro that allows administrators to control user access to different modules and functionalities based on their assigned roles. The system will provide granular permission management across all application features including Dashboard, Clients, Leads, Tasks, Calendar, Team, Attendance, Leaves, Payroll, Reports, and Notifications.

The system supports four default roles (Admin, Manager, Employee, Client) with predefined permissions, while also allowing administrators to create custom roles with tailored permission sets. Each permission can be configured at three access levels: All (organization-wide), Team (department/team-specific), and Self (personal data only).

## Requirements

### Requirement 1

**User Story:** As an Administrator, I want to manage user roles and permissions, so that I can control access to sensitive data and functionality based on user responsibilities.

#### Acceptance Criteria

1. WHEN an Administrator accesses the role management interface THEN the system SHALL display all available roles with their current permission settings
2. WHEN an Administrator creates a new custom role THEN the system SHALL allow setting individual permissions for each module and access level
3. WHEN an Administrator edits an existing role THEN the system SHALL update permissions and immediately apply changes to all users with that role
4. WHEN an Administrator attempts to delete the Admin role THEN the system SHALL prevent deletion and display a security warning
5. WHEN an Administrator deletes a custom role THEN the system SHALL reassign affected users to a default role and log the change

### Requirement 2

**User Story:** As a User, I want to access only the features and data that my role permits, so that I can perform my job functions while maintaining data security.

#### Acceptance Criteria

1. WHEN a user logs into the system THEN the system SHALL display only the navigation menu items they have permission to access
2. WHEN a user attempts to access a restricted page directly THEN the system SHALL redirect them to an access denied page
3. WHEN a user views data listings THEN the system SHALL filter results based on their access level (All/Team/Self)
4. WHEN a user performs CRUD operations THEN the system SHALL validate permissions before executing the action
5. WHEN a user's role is changed THEN the system SHALL immediately update their interface and available actions

### Requirement 3

**User Story:** As a Manager, I want to view and manage team-specific data when granted permissions, so that I can oversee my team's activities and performance.

#### Acceptance Criteria

1. WHEN a Manager has "Team" level permissions THEN the system SHALL display data for all users in their assigned team/department
2. WHEN a Manager views reports THEN the system SHALL include team-wide metrics and individual team member data
3. WHEN a Manager manages tasks or leads THEN the system SHALL allow assignment to team members within their scope
4. WHEN a Manager accesses attendance or leave data THEN the system SHALL show team member records for approval and tracking
5. WHEN a Manager lacks team permissions THEN the system SHALL restrict access to self-only data

### Requirement 4

**User Story:** As an Employee, I want to manage my personal data and assigned tasks, so that I can maintain my work records and complete my responsibilities.

#### Acceptance Criteria

1. WHEN an Employee accesses any module THEN the system SHALL display only their personal data and assigned items
2. WHEN an Employee creates new records THEN the system SHALL automatically associate them with the employee's user account
3. WHEN an Employee views team or organizational data THEN the system SHALL deny access unless specifically granted
4. WHEN an Employee submits leave requests or attendance THEN the system SHALL route approvals to appropriate managers
5. WHEN an Employee accesses reports THEN the system SHALL show only personal performance and activity data

### Requirement 5

**User Story:** As a Client, I want to access project-related information and communications, so that I can track progress and collaborate with the agency team.

#### Acceptance Criteria

1. WHEN a Client logs in THEN the system SHALL display only Dashboard, Tasks, Calendar, Reports, and Notifications modules
2. WHEN a Client views tasks THEN the system SHALL show only tasks associated with their projects
3. WHEN a Client accesses reports THEN the system SHALL display project progress and deliverable status
4. WHEN a Client attempts to access restricted modules THEN the system SHALL hide navigation options and deny direct access
5. WHEN a Client views notifications THEN the system SHALL show only project-related communications and updates

### Requirement 6

**User Story:** As a System Administrator, I want to audit role changes and access attempts, so that I can maintain security compliance and track system usage.

#### Acceptance Criteria

1. WHEN any role or permission is modified THEN the system SHALL log the change with timestamp, user, and details
2. WHEN a user attempts unauthorized access THEN the system SHALL log the attempt with user details and requested resource
3. WHEN an Administrator views audit logs THEN the system SHALL provide filtering and search capabilities
4. WHEN security violations occur THEN the system SHALL alert administrators through the notification system
5. WHEN role assignments change THEN the system SHALL maintain a history of user role transitions

### Requirement 7

**User Story:** As a Developer, I want a flexible permission system architecture, so that new modules and permissions can be easily added without major code changes.

#### Acceptance Criteria

1. WHEN new modules are added to the system THEN the permission framework SHALL automatically accommodate new permission types
2. WHEN permission checks are performed THEN the system SHALL use a centralized authorization service
3. WHEN API endpoints are accessed THEN the system SHALL validate permissions through middleware before processing requests
4. WHEN frontend components render THEN the system SHALL conditionally display elements based on user permissions
5. WHEN permission data is cached THEN the system SHALL invalidate cache immediately when roles or permissions change

### Requirement 8

**User Story:** As a User Interface Designer, I want the role-based interface to be intuitive and responsive, so that users can easily understand their access levels and navigate efficiently.

#### Acceptance Criteria

1. WHEN users view their permissions THEN the system SHALL display clear visual indicators for allowed and denied access
2. WHEN permission levels differ by access scope THEN the system SHALL use consistent color coding and iconography
3. WHEN users interact with restricted features THEN the system SHALL provide helpful tooltips explaining access requirements
4. WHEN the interface adapts to different roles THEN the system SHALL maintain consistent layout and navigation patterns
5. WHEN users switch between roles (if permitted) THEN the system SHALL smoothly transition the interface without page reloads

### Requirement 9

**User Story:** As an Administrator, I want to manage client information with proper date tracking and filtering capabilities, so that I can generate reports and track client lifecycle effectively.

#### Acceptance Criteria

1. WHEN adding a new client THEN the system SHALL require both Start Date and Expiry Date for client plans
2. WHEN deleting a client THEN the system SHALL display a confirmation popup to prevent accidental deletion
3. WHEN filtering clients THEN the system SHALL provide date range filters for Start Date and Expiry Date
4. WHEN generating client reports THEN the system SHALL allow filtering by Plan type instead of Description
5. WHEN viewing client lists THEN the system SHALL display plan status with color coding for active/expired plans

### Requirement 10

**User Story:** As a Task Manager, I want comprehensive task management capabilities including editing and drag-and-drop functionality, so that I can efficiently organize and track project progress.

#### Acceptance Criteria

1. WHEN viewing a task THEN the system SHALL provide an Edit Task option for authorized users
2. WHEN dragging tasks between status columns THEN the system SHALL update task status automatically
3. WHEN accessing the task page THEN the system SHALL display a summary showing total, pending, and completed tasks
4. WHEN editing tasks THEN the system SHALL allow modification of all task details including assignee, deadline, and status
5. WHEN tasks are moved between stages THEN the system SHALL maintain audit trail of status changes

### Requirement 11

**User Story:** As an HR Administrator, I want comprehensive team management with proper role assignment and department organization, so that I can maintain accurate organizational structure.

#### Acceptance Criteria

1. WHEN adding team members THEN the system SHALL only show "Reporting To" dropdown for Employee and Manager roles, not for Admin roles
2. WHEN managing departments THEN the system SHALL provide CRUD operations within the Team Management module (not as separate menu)
3. WHEN updating existing member roles THEN the system SHALL save role changes successfully and prevent automatic role reassignment
4. WHEN creating new members THEN the system SHALL maintain the selected role assignment and prevent automatic assignment to Employee role
5. WHEN adding team members THEN the system SHALL require setting initial password and force password change on first login
6. WHEN selecting reporting managers THEN the system SHALL allow multiple Managers/Admins to be selectable from the dropdown
7. WHEN managing departments THEN the system SHALL include predefined departments: Creative, SEO, Operations, Marketing, Support, Development

### Requirement 12

**User Story:** As a User, I want flexible calendar views and functional navigation, so that I can effectively manage and view scheduled tasks and events.

#### Acceptance Criteria

1. WHEN accessing the calendar THEN the system SHALL provide both Grid View and List View options
2. WHEN clicking "Today" button THEN the system SHALL navigate to the current date
3. WHEN clicking "Add Task" button THEN the system SHALL open a modal form for task creation
4. WHEN viewing calendar events THEN the system SHALL display tasks with appropriate color coding by status
5. WHEN switching between views THEN the system SHALL maintain current date and filter selections

### Requirement 13

**User Story:** As an Employee, I want comprehensive attendance tracking with detailed summaries, so that I can monitor my work hours and attendance patterns.

#### Acceptance Criteria

1. WHEN viewing attendance summary THEN the system SHALL display total working hours (daily and monthly)
2. WHEN checking attendance records THEN the system SHALL show late attendance count, timely attendance count, and half-days
3. WHEN accessing attendance details THEN the system SHALL provide complete login/logout history with "More Detail" link to Payout Summary
4. WHEN marking attendance THEN the system SHALL support both automatic (login/logout) and manual (check-in/check-out) methods
5. WHEN attendance falls below thresholds THEN the system SHALL use color coding (Green: 75%+, Yellow: 50-75%, Red: <50%)
6. WHEN implementing future scope THEN the system SHALL support auto logout after 5-10 minutes of inactivity
7. WHEN displaying attendance interface THEN the system SHALL include Check-In/Check-Out buttons in the header for easy access

### Requirement 14

**User Story:** As a Manager, I want comprehensive leave management capabilities, so that I can approve/reject leave requests and track team availability.

#### Acceptance Criteria

1. WHEN employees submit leave requests THEN the system SHALL route them to appropriate managers for approval
2. WHEN reviewing leave requests THEN the system SHALL allow approval or rejection with mandatory reason for rejection
3. WHEN viewing leave summary THEN the system SHALL display employees on leave, present employees, and pending requests
4. WHEN leave policies are applied THEN the system SHALL differentiate between approved leave (paid), unapproved leave (single deduction), and no-notice leave (double deduction)
5. WHEN leave status changes THEN the system SHALL integrate with payroll calculations automatically

### Requirement 15

**User Story:** As an HR Administrator, I want comprehensive payroll management with flexible calculation methods, so that I can accurately process employee compensation.

#### Acceptance Criteria

1. WHEN calculating payroll THEN the system SHALL support both summary method (manual entry) and time tracking method (automatic calculation)
2. WHEN setting up payroll THEN the system SHALL allow configuration of base salary, overtime rates (per minute/hour/day), late penalties (per minute/hour/day), and bonus structures
3. WHEN processing payroll THEN the system SHALL integrate attendance data, leave records, and performance metrics
4. WHEN employees view payroll THEN the system SHALL show only their personal salary details and earnings summary
5. WHEN generating payroll reports THEN the system SHALL provide detailed breakdowns of earnings, deductions, and net pay
6. WHEN calculating overtime THEN the system SHALL make overtime approval optional and require manager decision for overtime consideration
7. WHEN processing salaries above 12000 THEN the system SHALL automatically apply a tax deduction of 200
8. WHEN calculating leave deductions THEN the system SHALL apply double deduction (two days' salary) for leave without prior intimation

### Requirement 16

**User Story:** As a User, I want comprehensive reporting capabilities with flexible filtering, so that I can generate insights and track performance across different dimensions.

#### Acceptance Criteria

1. WHEN accessing reports THEN the system SHALL provide filtering by Client Name, Employee Name, and Date Range
2. WHEN tasks are updated THEN the system SHALL automatically update related reports with current status
3. WHEN employees submit manual reports THEN the system SHALL require manager/admin approval with rejection reasons
4. WHEN reports are approved THEN the system SHALL display them on appropriate dashboards based on user roles
5. WHEN generating reports THEN the system SHALL include task reporting, attendance summaries, and performance metrics

### Requirement 17

**User Story:** As a User, I want an efficient notification system, so that I can stay informed about important updates and required actions.

#### Acceptance Criteria

1. WHEN notifications are generated THEN the system SHALL display them via a bell icon in the top navigation bar
2. WHEN clicking the notification icon THEN the system SHALL show recent notifications and redirect to complete history
3. WHEN important events occur THEN the system SHALL send real-time notifications for task updates, attendance events, and approval requests
4. WHEN notifications are role-specific THEN the system SHALL filter content based on user hierarchy and permissions
5. WHEN notification history is accessed THEN the system SHALL provide search and filtering capabilities

### Requirement 18

**User Story:** As a Sales Manager, I want comprehensive lead management capabilities, so that I can track prospects through the sales pipeline effectively.

#### Acceptance Criteria

1. WHEN accessing the system THEN the system SHALL provide a dedicated Leads Management module
2. WHEN adding leads THEN the system SHALL capture essential lead information and assign to team members
3. WHEN tracking leads THEN the system SHALL support status progression (New, Contacted, In Progress, Converted, Lost)
4. WHEN managing follow-ups THEN the system SHALL provide reminder functionality and scheduling capabilities
5. WHEN filtering leads THEN the system SHALL allow filtering by client, employee, status, and date range

### Requirement 19

**User Story:** As a Client, I want controlled access to project information, so that I can track progress while maintaining system security.

#### Acceptance Criteria

1. WHEN clients log in THEN the system SHALL provide access only to Dashboard, Tasks, Calendar, Reports, and Notifications
2. WHEN clients add tasks THEN the system SHALL require manager/admin approval before tasks become active
3. WHEN clients view project data THEN the system SHALL show only information related to their specific projects
4. WHEN clients access calendar THEN the system SHALL allow viewing and editing only their project-related events (if enabled by admin)
5. WHEN clients interact with the system THEN the system SHALL log all activities for audit purposes

### Requirement 20

**User Story:** As a Team Member, I want WhatsApp integration for task notifications, so that I can receive real-time updates about task completions and project progress.

#### Acceptance Criteria

1. WHEN a task is marked as Completed THEN the system SHALL provide a WhatsApp Group update button
2. WHEN the WhatsApp update button is clicked THEN the system SHALL send notification to the configured WhatsApp group
3. WHEN setting up WhatsApp integration THEN the system SHALL allow Admin to configure WhatsApp group links
4. WHEN task status changes to Completed THEN the system SHALL automatically trigger WhatsApp notification if configured
5. WHEN managing WhatsApp settings THEN the system SHALL provide Admin-only access to WhatsApp group configuration

### Requirement 21

**User Story:** As a System User, I want proper password management and security features, so that I can maintain secure access to my account.

#### Acceptance Criteria

1. WHEN Admin adds new team members THEN the system SHALL require setting an initial password
2. WHEN users log in for the first time THEN the system SHALL force password change from initial password
3. WHEN users forget passwords THEN the system SHALL allow Admin to reset passwords for any user
4. WHEN Employees or Managers need password changes THEN the system SHALL allow them to change their own passwords only
5. WHEN password reset occurs THEN the system SHALL log the password reset activity for audit purposes

### Requirement 22

**User Story:** As a Dashboard User, I want comprehensive dashboard views with role-appropriate data, so that I can quickly understand system status and my work priorities.

#### Acceptance Criteria

1. WHEN accessing the dashboard THEN the system SHALL display overview cards for Total Clients, Active Tasks, Present Today, and Completed Tasks
2. WHEN viewing dashboard charts THEN the system SHALL show progress charts for Task Status (To Do, In Progress, Done)
3. WHEN checking recent activity THEN the system SHALL display a Recent Activity Feed with relevant updates
4. WHEN viewing attendance summary THEN the system SHALL show Today's Attendance Summary on the dashboard
5. WHEN data scope is applied THEN the system SHALL show Admin full data access, Manager team-level data, and Employee personal summary only

### Requirement 23

**User Story:** As a System Administrator, I want proper navigation and menu organization, so that users can efficiently access their permitted features.

#### Acceptance Criteria

1. WHEN organizing navigation THEN the system SHALL remove Notifications from the sidebar menu and place it as a bell icon in the top bar
2. WHEN accessing notifications THEN the system SHALL provide real-time notifications with click-through to complete notification history
3. WHEN managing Access Control THEN the system SHALL include Access Control option in the menu bar for authorized users
4. WHEN users navigate THEN the system SHALL maintain consistent navigation patterns across all role-based interfaces
5. WHEN menu items are displayed THEN the system SHALL show only items that users have permission to access
