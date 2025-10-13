Bug Report & Feature Requirement Document

Agency Pro System – Testing Feedback (Detailed Version)

---

## 1. Hierarchy / User Roles

Issue: Current system hierarchy and access levels are not clearly defined or enforced.
Expected Behavior:

Level 1 – Admin:

- Full rights and complete access to all modules, settings, and reports.
- Can add/edit/delete Managers, Employees, and assign permissions.
- Can see all reports and dashboards of all team members and clients.

Level 2 – Manager:

- Reports to Admin.
- Manages Employees assigned to them.
- Can manage their own tasks and check progress of assigned employees.
- Can see reports of self + assigned team members only.

Level 3 – Employee:

- Can only see their own tasks and reports.
- Cannot access or view reports of other employees, Managers, or Admins.

Level 4 – Client (Planned):

- Can view only their own projects.
- Can add, modify, or edit tasks specific to their projects.
- Any task added by the client must be approved by Manager/Admin before becoming active.

Actual Behavior:

- Currently, hierarchy enforcement is weak. Employees and Managers cannot log in or do not have proper access restrictions.
- Future Client level not yet implemented.

Priority: Critical

Reference for Role Permission / Matrix:
[User Role Access Management System https://digitalimarketing.my.canva.site/user-role-access-management-system-40

---

## 2. Client Menu

1. Start Date Missing:

- Issue: Only Expiry Date is available for client plans; Start Date is missing.
- Expected Behavior: Admin/Manager should be able to set both Start Date and Expiry Date when assigning a plan to a client.

2. Delete Client Warning Missing:

- Issue: Client records get deleted immediately without confirmation.
- Expected Behavior: A confirmation popup must appear before deletion to prevent accidental removal.

3. Date Range Filter Needed:

- Issue: Current filters do not allow filtering clients based on joining or plan start/end dates.
- Expected Behavior: Admin/Manager should be able to filter clients based on Start Date – End Date to generate monthly enquiry or onboarding reports.

4. Filter by Plan instead of Description:

- Issue: Currently, filter allows filtering by Description, which is not very useful.
- Expected Behavior: Replace Description filter with Plan filter, enabling reports based on the client’s assigned plan.

Priority: High

---

## 3. Task Menu

1. Edit Task Missing:

- Issue: No option to edit an existing task once created.
- Expected Behavior: There should be an Edit Task option for each task, allowing modifications to task details, assignee, deadline, and status.

2. Drag-and-Drop Task Movement:

- Issue: Dragging tasks between stages (e.g., To Do → In Progress → Completed) is not functional.
- Expected Behavior: Tasks should be draggable between stages. Current status button can remain as alternative for status change.

3. Task Summary on Page:

- Issue: Task page shows only task list; no summary available.
- Expected Behavior: Task page should display a quick summary:

  - Total tasks
  - Pending tasks
  - Completed tasks

Priority: Medium

---

## 4. Team Management

1. Reporting To Option Issue:

- Issue: Reporting To dropdown appears while adding Admin (not required).
- Expected Behavior:

  - Only appears when adding Employee or Manager.
  - Multiple Managers/Admins should be selectable from the dropdown.

2. Department Management Missing:

- Issue: No option to manage departments.
- Expected Behavior:

  - Add departments inside Team Member page (not as separate menu).
  - Must have CRUD features (Create, Read, Update, Delete).

3. Role Update Fails:

- Issue: Changing an existing team member’s role (e.g., Employee → Manager or Manager → Admin) fails to save.
- Expected Behavior: System should allow role changes for existing members and save successfully.

4. Role Assignment Issue on Creation:

- Issue: Adding a new Admin or Manager automatically assigns them as Employee.
- Expected Behavior: Role selected while creating a new member should remain as chosen.

5. Login Credentials / Password Issue:

- Issue: No field to set initial password while adding team member.
- Expected Behavior:

  - Admin should set initial password.
  - Employee/Manager/Admin should be able to log in with ID + initial password.
  - First login should prompt to change password.
  - Admin should be able to reset password if forgotten.

Priority: Critical

---

## 5. Calendar Menu

1. View Options Missing:

- Issue: Only single view available.
- Expected Behavior: Calendar must provide both Grid View and List View options.

2. Buttons Not Working:

- Issue: “Today” and “Add Task” buttons not functional.
- Expected Behavior:

  - Today button: Should jump to current date.
  - Add Task button: Opens a modal/form to create new task from calendar.

Priority: Medium

---

## 6. Attendance Menu

1. Summary Missing:

- Issue: No detailed summary for employees.
- Expected Behavior: Summary should show:

  - Total working hours (daily + monthly)
  - Late attendance count
  - Timely attendance count
  - Half-days
  - Login/Logout history
  - “More Detail” redirects to Payout Summary.

2. Attendance Marking System Unclear:

- Expected Behavior:

  - Automatic: Login = check-in; system shutdown = check-out.
  - Manual: Buttons for Check-In/Check-Out (useful during breaks).
  - Future scope: Auto logout after 5–10 minutes inactivity.

Priority: High

---

## 7. Leave Menu

1. Functionality Missing:

- Issue: Only filter is available; no leave management or approval.
- Expected Behavior:

  - Admin/Manager should be able to approve/reject leave requests.
  - Summary should show:

    - Employees on leave
    - Employees present
    - Pending / Approved / Rejected leave requests

Priority: High

---

## 8. Payroll Menu

1. Interface Missing:

- Issue: Payroll menu not functional.
- Expected Behavior:

  - Interface and features must match reference live page:
    [Employee Attendance & Salary – Reference](https://digitalimarketing.my.canva.site/employee-attendence-and-salary-nopassword)
  - Options include payroll generation, attendance integration, and detailed salary reports.

Priority: High

---

## 9. Report Menu

1. Filtering Missing:

- Issue: Reports cannot be filtered properly.
- Expected Behavior: Filter reports by:

  - Client Name
  - Employee Name
  - Date Range

2. Task Reporting Missing:

- Expected Behavior:

  - Reports auto-update with task status (Pending, Completed, To Do).
  - Employees can submit manual reports for additional tasks.
  - Manager/Admin approves/rejects manual reports; rejection must allow reason.
  - Reports should appear on Dashboard for employee, Manager, Admin.

Priority: High

---

## 10. Notification Menu

1. Menu Item Not Needed:

- Notification should not appear in sidebar menu.

2. Top Icon Required:

- Notifications must be live/real-time.
- Clicking the Notification Icon redirects to complete notification history.

Priority: Medium

---

## 11. Leads Management Menu (New)

- Issue: Leads Management menu is missing entirely.
- Expected Behavior:

  1. Dedicated Leads Management menu must exist.
  2. Functionalities:

     - Add new leads.
     - Assign leads to team members.
     - Track lead status (New, Contacted, In Progress, Converted, Lost).
     - Follow-up reminders.
     - Filtering by client, employee, or date range.

Priority: High
Access Control option can be in menu bar.

--- in case of late arrival there are three parameter late per minute late per day late per day e.g 1 rupee per minute 20 rupees per hour or 300 per day its manual setting. this can be set by the admin.

--- in case of leave without information we will deduct two days salary its double deduction.

--- in case of overtime there are two parameter overtime per minute and overtime per day e.g 1 rupee per minute 20 rupees per hour or 300 per day its manual setting. this can be set by the admin. but it needs to be optional like the manager decides that wether it should be considered overtime or not.

--- Salary is based on montly in case of salary above 12000 there is a tax of 200.

Our system calculates employee salary using two methods:

Summary Method – We enter details such as base salary, overtime, and late arrivals.

Unapproved Leave Policy:

If an employee informs in time:

Approved leave → Paid

Unapproved leave → Unpaid (single deduction)

If no prior intimation → Double deduction (two days’ salary per leave)

Time Tracking Method – Salary is calculated from daily login and logout times. Currently, employees mark attendance in a separate system, and we manually input that data here. The software then calculates salaries automatically.

✅ Agency Management System – Final Feature List

🔐 User Roles & Hierarchy 1. Admin
• Full access to all modules, users, and settings
• Can manage tasks, reports, payroll, clients, departments, approvals
• Can add/edit/delete anything 2. Manager
• Access only to their own tasks and team
• Can manage team tasks and their own tasks
• Can assign tasks to team members
• Can submit reports (admin approval needed)
• Can approve/reject employee reports 3. Employee
• View only assigned tasks
• Update task status/progress
• View own attendance, reports, salary, and leaves
• Submit reports (approval needed)
• Cannot assign or create tasks
• Can apply for leave 4. Client (View-Only Role)
• View their own:
– Task status
– Reports
– Plan expiry date
– Invoices (optional)
• Cannot modify or upload anything
• Admin can optionally allow:
– Edit calendar (own project only)

⸻

1️⃣ Dashboard

2️⃣ Clients Module
• Add/Edit/Delete Clients
• Fields: Company Name, Contact Person, Mobile, Email, Address
• Plan/Package details added manually by Admin only
• Expiry Date: visible to all
• Price: visible to Admin only

3️⃣ Teams Module
• Add team members
• Assign roles: Admin / Manager / Employee
• Assign one or multiple managers to employees
• Departments: Creative, SEO, Operations, Marketing, Support, Development
• Option to add new departments (by Admin only, within Teams Module)

4️⃣ Tasks Module
• Add/Edit/Delete Tasks
• Fields: Title, Description, Deadline, Assigned Employee, Priority, Status
• Only Admin and Manager can add new tasks
• Manager can manage their own and their team’s tasks
• Employee can only update the status of assigned tasks

5️⃣ Calendar Module
• Auto-sync with tasks
• Filters: By Client, By Employee, By Date Range
• Optional access for Clients to view/edit (Admin-controlled)

6️⃣ Reports Module
• Shows task and client work summaries
• Employees and Managers can submit additional work reports
• Approval required:
– Employee report: approved by Manager/Admin
– Manager report: approved by Admin
– Rejection must include a reason
• Filters: By Client, By Employee, By Date Range

7️⃣ Attendance Report
• Track check-in / check-out time
• Track total hours worked
• Filters: By Employee, By Date Range
• Access Levels:
– Employee: Own attendance
– Manager: Team attendance
– Admin: All attendance
• Color Status:
🟢 75%+ timely attendance
🟡 50–75%
🔴 Below 50% (may lead to job suspension)

8️⃣ Leave Management
• Employees can apply for leave (with reason)
• Managers/Admin can approve or reject leave
• Leave status visible to both sides
• Integrated with attendance & payroll
• Admin can configure leave types and limits

9️⃣ Notifications
• Bell icon on top-right
• Alerts for task changes, attendance, leaves, report approvals, etc.

🔟 Profile Settings
• Employees and Managers can change their password
• Admin can reset passwords for any user

1️⃣1️⃣ Payroll Module
• Salary calculated from present days or total hours worked
• Admin-only can:
– Set base salary
– Add fixed deductions (late arrival, absents, early logout)
– Add bonuses (optional overtime – not mandatory)
• Overtime calculation optional (enabled by Admin)
• Total Earnings = Salary – Deductions [+ optional Overtime]
• Employees see only their own salary details
• Earnings summary shown individually

## DIGITAL I - Agency Management System (Web-Based Platform)

User Roles & Hierarchy

1. Admin - Full system access
2. Manager - Access to their own team and assigned clients/tasks
3. Employee - Access only to their assigned tasks and personal data

---

1. Dashboard

- Overview cards: Total Clients, Active Tasks, Present Today, Completed Tasks
- Progress Charts: Task Status (To Do, In Progress, Done)
- Recent Activity Feed
- Today's Attendance Summary
  Data Scope:
- Admin: Full data access
- Manager: Team-level data
- Employee: Personal summary only

---

2. Clients Management

- Admin-only Access
- Add/Edit/Delete Clients
- Client Fields:
- Company Name
- Contact Person
- Mobile Number
- Email ID
- Address
- Plan/Package (manual entry)
- Read-only view for Manager and Employee

---

3. Task Management

- Role-Based Control:
- Admin: Full task management
- Manager: Manage team tasks only
- Employee: Can only update progress on assigned tasks
- Task Fields:
- Title, Description
- Assigned To (Employee)
- Reporting Manager
- Client
- Due Date, Priority
- Status: To Do, In Progress, Done
- Features:
- Start, In Progress, Completed buttons for task status updates
- WhatsApp Group update button when task is marked Completed
- WhatsApp group link set by Admin

---

4. Team Calendar

- Task view by:
- Client
- Employee
- Date Range
  Visibility:
- Admin: All tasks
- Manager: Team tasks
- Employee: Personal tasks only

---

5. Team Management

- Admin-Only Module
- Features:
- Add/Edit/Delete Users
- Assign Roles: Admin, Manager, Employee
- Assign Departments:
- Development
- Video Production
- Creative Graphics
- Operations
- SEO
- Sales
- Support
- Assign Reporting Manager to Employees
- Set Initial Password

---

6. Payroll Management

- Admin-Only Access
- Features:
- Set Salaries for Team Members
- Define Flexible Check-in Allowance (e.g., 15 min grace)
- Define:
- Late Penalty (if grace exceeded)
- Overtime Bonus (working beyond official hours)
- Auto-adjust Monthly Payroll based on time logs and attendance

---

7. Attendance Module

- Check-In / Check-Out Button in Header
- Tracks:
- Attendance Log
- Total Hours Worked
- Late Arrivals
- Early Leaves
- Overtime
- Filters:
- By Date Range
- By Employee
  Role Access:
- Employee: Own data
- Manager: Team data
- Admin: All data

---

8. Work Reports

- Manual Report Submission and Tracking
  Role Access:
- Employee:
- Submit extra work reports (approval required)
- Manager:
- Submit extra work reports (approval from Admin)
- Edit/View team reports
- Admin:
- Full access to all reports
- Filters:
- By Client
- By Employee
- By Date

---

9. Notification System

- Global Bell Icon in Top Bar
- Real-time alerts for:
- Task Updates
- Attendance Events
- Manual Report Approvals
- Role-Specific Notifications Based on Hierarchy

---

10. Profile Management

- Admin:
- Reset Passwords for All Users
- Manager/Employee:
- Change Own Password Only

---

System Name: DIGITAL I - Agency Management System
Platform: Web-Based with Secure Role-Based Access
