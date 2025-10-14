import AdminDashboard from "./admin/AdminDashboard";
import ManagerDashboard from "./manager/ManagerDashboard";
import EmployeeDashboard from "./employee/EmployeeDashboard";
import ManagerTasks from "./manager/ManagerTasks";
import ManagerCalendar from "./manager/ManagerCalendar";
import ManagerReports from "./manager/ManagerReports";
import ManagerAttendance from "./manager/ManagerAttendance";
import ManagerLeaves from "./manager/ManagerLeaves";
import ManagerNotifications from "./manager/ManagerNotifications";
import EmployeeTasks from "./employee/EmployeeTasks";
import EmployeeCalendar from "./employee/EmployeeCalendar";
import EmployeeReports from "./employee/EmployeeReports";
import EmployeeAttendance from "./employee/EmployeeAttendance";
import EmployeeLeaves from "./employee/EmployeeLeaves";
import EmployeeNotifications from "./employee/EmployeeNotifications";
import ClientPortal from "./client/ClientPortal";
import Layout from "./Layout";
import { useEffect, useMemo, useState } from "react";
import ClientManagement from "./admin/ClientManagement";
import AdminTasks from "./admin/AdminTasks";
import AdminTeam from "./admin/AdminTeam";
import AdminCalendar from "./admin/AdminCalender";
import AdminReports from "./admin/AdminReports";
import AdminAttendance from "./admin/AdminAttendance";
import AdminLeaves from "./admin/AdminLeaves";
import AdminPayroll from "./admin/AdminPayroll";
import AdminLeads from "./admin/AdminLeads";
import AdminNotifications from "./admin/AdminNotifications";
import Profile from "./Profile";
import AccessControl from "./admin/AccessControl";
import RoleManagement from "./admin/RoleManagement";
import AuditTrail from "./admin/AuditTrail";
import SecurityDashboard from "./admin/SecurityDashboard";
import { usePermissions } from "../hooks/usePermissions";
import AccessControlWrapper from "../components/AccessControlWrapper";
import AccessDenied from "../components/AccessDenied";
import ErrorBoundary from "../components/ErrorBoundary";

// Map each tab to the minimum permission keys that grant visibility
const TAB_PERMISSIONS = {
  dashboard: [
    "dashboard-view-self",
    "dashboard-view-team",
    "dashboard-view-all",
  ],
  clients: ["clients-view-self", "clients-view-team", "clients-view-all"],
  leads: ["leads-view-self", "leads-view-team", "leads-view-all"],
  tasks: ["tasks-view-self", "tasks-view-team", "tasks-view-all"],
  team: ["team-view-self", "team-view-team", "team-view-all"],
  calendar: ["calendar-view-self", "calendar-view-team", "calendar-view-all"],
  reports: ["reports-view-self", "reports-view-team", "reports-view-all"],
  attendance: [
    "attendance-view-self",
    "attendance-view-team",
    "attendance-view-all",
  ],
  leaves: ["leaves-view-self", "leaves-view-team", "leaves-view-all"],
  payroll: ["payroll-view-self", "payroll-view-team", "payroll-view-all"],
  notifications: [
    "notifications-view-self",
    "notifications-view-team",
    "notifications-view-all",
  ],
  "audit-trail": ["audit-view"],
  "security-dashboard": ["audit-view"],
  // access-control handled explicitly by role (admin only)
};

const ALL_TABS = [
  "dashboard",
  "clients",
  "leads",
  "tasks",
  "team",
  "calendar",
  "attendance",
  "leaves",
  "payroll",
  "reports",
  "notifications",
  "access-control",
  "role-management",
  "audit-trail",
  "security-dashboard",
];

// Fallback role-based nav (aligned with backend PERMISSIONS matrix)
const ROLE_NAV_ITEMS = {
  admin: [
    "dashboard",
    "clients",
    "leads",
    "tasks",
    "team",
    "calendar",
    "attendance",
    "leaves",
    "payroll",
    "reports",
    "notifications",
    "access-control",
    "role-management",
    "audit-trail",
    "security-dashboard",
  ],
  manager: [
    "dashboard",
    "clients", // manager has clients-view-self
    "leads", // manager has leads-view-self
    "tasks", // manager has tasks-view-self
    "calendar", // manager has calendar-view-self
    "reports", // manager has reports-view-self
    "attendance", // manager has attendance-view-self
    "leaves", // manager has leaves-view-self
    "payroll", // manager has payroll-view-self
    "notifications", // manager has notifications-view-team/self
  ],
  employee: [
    "dashboard", // employee has dashboard-view-self
    "clients", // employee has clients-view-self
    "leads", // employee has leads-view-self
    "tasks", // employee has tasks-view-self
    "calendar", // employee has calendar-view-self
    "reports", // employee has reports-view-self
    "attendance", // employee has attendance-view-self
    "leaves", // employee has leaves-view-self
    "payroll", // employee has payroll-view-self
    "notifications", // employee has notifications-view-self
  ],
  client: [
    "dashboard", // client has dashboard-view-self
    "tasks", // client has tasks-view-self
    "calendar", // client has calendar-view-self
    "reports", // client has reports-view-self
    "notifications", // client has notifications-view-self
  ],
};

function canSeeTab(hasPerm, role, tabKey) {
  if (tabKey === "access-control" || tabKey === "role-management")
    return role === "admin";
  const required = TAB_PERMISSIONS[tabKey] || [];
  const aliasKey = `${tabKey}-view`;
  // Support both alias (e.g., clients-view) and explicit scopes (e.g., clients-view-self)
  return hasPerm(aliasKey) || required.some((key) => hasPerm(key));
}

export default function Dashboard({ userRole = "admin" }) {
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [deniedTab, setDeniedTab] = useState(null);

  // Use centralized permissions hook to avoid duplicate fetches and race conditions
  const { hasPerm, loading: permsLoading } = usePermissions();

  const visibleTabKeys = useMemo(() => {
    if (!permsLoading) {
      return ALL_TABS.filter((k) => canSeeTab(hasPerm, userRole, k));
    }
    return ROLE_NAV_ITEMS[userRole] || ROLE_NAV_ITEMS.admin;
  }, [permsLoading, hasPerm, userRole]);

  // Guard: if currentPage becomes disallowed, show forbidden instead of redirecting
  useEffect(() => {
    // Do not evaluate forbidden state until permissions have loaded
    if (permsLoading) return;
    if (currentPage === "profile" || currentPage === "forbidden") return; // let forbidden show
    const isAllowed = visibleTabKeys.includes(currentPage);
    if (!isAllowed) {
      setDeniedTab(currentPage);
      setCurrentPage("forbidden");
    }
  }, [visibleTabKeys, currentPage, permsLoading]);

  // Listen for internal navigation requests from child components (e.g., AttendanceSummary)
  useEffect(() => {
    const handleNavigateEvent = (e) => {
      const tab = e?.detail?.tab;
      if (typeof tab === "string") {
        handleTabChange(tab);
      }
    };
    window.addEventListener("dashboard:navigate", handleNavigateEvent);
    return () => window.removeEventListener("dashboard:navigate", handleNavigateEvent);
  }, [visibleTabKeys]);

  const handleTabChange = (tabName) => {
    if (tabName === "profile") {
      setDeniedTab(null);
      setCurrentPage(tabName);
      return;
    }
    // Only allow navigation to permitted tabs
    const isAllowed = visibleTabKeys.includes(tabName);
    if (isAllowed) {
      setDeniedTab(null);
      setCurrentPage(tabName);
    } else {
      // Show access denied screen instead of silently redirecting
      setDeniedTab(tabName);
      setCurrentPage("forbidden");
    }
  };

  const ForbiddenPanel = () => (
    <div className="max-w-3xl mx-auto p-6">
      <div className="bg-white border border-gray-200 rounded-xl shadow p-8 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Access Denied
        </h2>
        <p className="text-gray-600">
          You do not have permission to view this section
          {deniedTab ? ` (${deniedTab})` : ""}. If you believe this is a
          mistake, please contact your administrator.
        </p>
      </div>
    </div>
  );

  const LoadingPanel = () => (
    <div className="flex items-center justify-center py-20">
      <svg
        className="animate-spin h-10 w-10 text-gray-500"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        ></circle>
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        ></path>
      </svg>
    </div>
  );

  const renderPageContent = () => {
    // Show loading spinner while permissions are being fetched
    if (permsLoading) return <LoadingPanel />;

    if (currentPage === "forbidden") return <ForbiddenPanel />;
    // Extra safety: if the current page isn't permitted, render forbidden instead of any fallback
    if (currentPage !== "profile" && !visibleTabKeys.includes(currentPage)) {
      return <ForbiddenPanel />;
    }

    // Enhanced page rendering with access control wrappers
    const renderWithAccessControl = (component, resource, action = "view") => (
      <AccessControlWrapper
        resource={resource}
        action={action}
        fallback={<AccessDenied resource={resource} action={action} />}
      >
        {component}
      </AccessControlWrapper>
    );

    if (userRole === "admin") {
      switch (currentPage) {
        case "dashboard":
          return renderDashboardContent();
        case "clients":
          return renderWithAccessControl(<ClientManagement />, "clients");
        case "tasks":
          return renderWithAccessControl(<AdminTasks />, "tasks");
        case "team":
          return renderWithAccessControl(<AdminTeam />, "team");
        case "calendar":
          return renderWithAccessControl(<AdminCalendar />, "calendar");
        case "attendance":
          return renderWithAccessControl(<AdminAttendance />, "attendance");
        case "leaves":
          return renderWithAccessControl(<AdminLeaves />, "leaves");
        case "payroll":
          return renderWithAccessControl(<AdminPayroll />, "payroll");
        case "leads":
          return renderWithAccessControl(<AdminLeads />, "leads");
        case "reports":
          return renderWithAccessControl(<AdminReports />, "reports");
        case "notifications":
          return renderWithAccessControl(
            <AdminNotifications />,
            "notifications"
          );
        case "access-control":
          return renderWithAccessControl(
            <AccessControl />,
            "settings",
            "manage-permissions"
          );
        case "role-management":
          return renderWithAccessControl(
            <RoleManagement />,
            "settings",
            "manage-roles"
          );
        case "audit-trail":
          return renderWithAccessControl(<AuditTrail />, "audit", "view");
        case "security-dashboard":
          return renderWithAccessControl(
            <SecurityDashboard />,
            "audit",
            "view"
          );
        case "profile":
          return <Profile />;
        default:
          return renderDashboardContent();
      }
    }
    // Non-admin: defer to role-specific renderer with access control
    if (currentPage === "profile") return <Profile />;
    return renderDashboardContent();
  };

  const renderDashboardContent = () => {
    // Enhanced dashboard rendering with scope-based access control
    const renderWithScopeControl = (component, resource) => (
      <AccessControlWrapper
        resource={resource}
        action="view"
        customCheck={({ getAccessLevel }) => {
          const level = getAccessLevel(resource);
          return level === "all" || level === "team" || level === "self";
        }}
        fallback={<AccessDenied resource={resource} />}
      >
        {component}
      </AccessControlWrapper>
    );

    switch (userRole) {
      case "admin":
        return renderWithScopeControl(<AdminDashboard />, "dashboard");

      case "manager":
        switch (currentPage) {
          case "dashboard":
            return renderWithScopeControl(<ManagerDashboard />, "dashboard");
          case "clients":
            return renderWithScopeControl(<ClientManagement />, "clients");
          case "tasks":
            return renderWithScopeControl(<ManagerTasks />, "tasks");
          case "leads":
            return renderWithScopeControl(<AdminLeads />, "leads");
          case "calendar":
            return renderWithScopeControl(<ManagerCalendar />, "calendar");
          case "reports":
            return renderWithScopeControl(<ManagerReports />, "reports");
          case "attendance":
            return renderWithScopeControl(
              <ErrorBoundary>
                <ManagerAttendance />
              </ErrorBoundary>,
              "attendance"
            );
          case "leaves":
            return renderWithScopeControl(
              <ErrorBoundary>
                <ManagerLeaves />
              </ErrorBoundary>,
              "leaves"
            );
          case "notifications":
            return renderWithScopeControl(
              <ManagerNotifications />,
              "notifications"
            );
          case "team":
            return renderWithScopeControl(<AdminTeam />, "team");
          case "payroll":
            return renderWithScopeControl(<AdminPayroll />, "payroll");
          default:
            return renderWithScopeControl(<ManagerDashboard />, "dashboard");
        }

      case "employee":
        switch (currentPage) {
          case "dashboard":
            return renderWithScopeControl(<EmployeeDashboard />, "dashboard");
          case "clients":
            return renderWithScopeControl(<ClientManagement />, "clients");
          case "tasks":
            return renderWithScopeControl(<EmployeeTasks />, "tasks");
          case "leads":
            return renderWithScopeControl(<AdminLeads />, "leads");
          case "calendar":
            return renderWithScopeControl(<EmployeeCalendar />, "calendar");
          case "reports":
            return renderWithScopeControl(<EmployeeReports />, "reports");
          case "attendance":
            return renderWithScopeControl(
              <ErrorBoundary>
                <EmployeeAttendance />
              </ErrorBoundary>,
              "attendance"
            );
          case "leaves":
            return renderWithScopeControl(<EmployeeLeaves />, "leaves");
          case "notifications":
            return renderWithScopeControl(
              <EmployeeNotifications />, 
              "notifications"
            );
          case "team":
          case "payroll":
            return <ForbiddenPanel />;
          default:
            return renderWithScopeControl(<EmployeeDashboard />, "dashboard");
        }

      case "client":
        // Client users get the dedicated client portal controlled by top navigation
        return <ClientPortal activeTab={currentPage} />;

      default:
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Welcome!</h2>
            <p className="text-gray-600">
              Please select a role to view your dashboard.
            </p>
          </div>
        );
    }
  };

  return <Layout onTabChange={handleTabChange}>{renderPageContent()}</Layout>;
}
