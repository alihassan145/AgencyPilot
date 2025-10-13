import {
  FaChartLine,
  FaBuilding,
  FaTasks,
  FaUsers,
  FaCalendarAlt,
  FaClipboardList,
  FaClock,
  FaLeaf,
  FaMoneyBill,
  FaBell,
  FaAddressBook,
  FaShieldAlt,
  FaCog,
  FaPlus,
  FaSearch,
  FaFilter,
  FaEllipsisV,
  FaWhatsapp,
} from "react-icons/fa";
import { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchNotifications } from "../store/notificationsSlice";
import { useAuth } from "../context/AuthContext";
import { usePermissions } from "../hooks/usePermissions";
import { useRealTimeNotifications } from "../hooks/useRealTimeNotifications";
import RoleSelector, { RoleSwitchingModal } from "./RoleSelector";
import ClientNav from "./ClientNav";
import AttendanceButtons from "./AttendanceButtons";

// Enhanced navigation config with permission requirements and role-based styling
const TABS = {
  dashboard: {
    key: "dashboard",
    label: "Dashboard",
    icon: <FaChartLine />,
    permissions: [
      "dashboard-view-self",
      "dashboard-view-team",
      "dashboard-view-all",
    ],
    priority: 1,
    category: "core",
  },
  clients: {
    key: "clients",
    label: "Clients",
    icon: <FaBuilding />,
    permissions: ["clients-view-self", "clients-view-team", "clients-view-all"],
    priority: 2,
    category: "business",
  },
  leads: {
    key: "leads",
    label: "Leads",
    icon: <FaAddressBook />,
    permissions: ["leads-view-self", "leads-view-team", "leads-view-all"],
    priority: 3,
    category: "business",
  },
  tasks: {
    key: "tasks",
    label: "Tasks",
    icon: <FaTasks />,
    permissions: ["tasks-view-self", "tasks-view-team", "tasks-view-all"],
    priority: 4,
    category: "core",
  },
  calendar: {
    key: "calendar",
    label: "Calendar",
    icon: <FaCalendarAlt />,
    permissions: [
      "calendar-view-self",
      "calendar-view-team",
      "calendar-view-all",
    ],
    priority: 5,
    category: "core",
  },
  team: {
    key: "team",
    label: "Team",
    icon: <FaUsers />,
    permissions: ["team-view-team", "team-view-all"],
    priority: 6,
    category: "management",
    adminOnly: false,
  },
  attendance: {
    key: "attendance",
    label: "Attendance",
    icon: <FaClock />,
    permissions: [
      "attendance-view-self",
      "attendance-view-team",
      "attendance-view-all",
    ],
    priority: 7,
    category: "hr",
  },
  leaves: {
    key: "leaves",
    label: "Leaves",
    icon: <FaLeaf />,
    permissions: ["leaves-view-self", "leaves-view-team", "leaves-view-all"],
    priority: 8,
    category: "hr",
  },
  payroll: {
    key: "payroll",
    label: "Payroll",
    icon: <FaMoneyBill />,
    permissions: ["payroll-view-self", "payroll-view-team", "payroll-view-all"],
    priority: 9,
    category: "hr",
  },
  reports: {
    key: "reports",
    label: "Reports",
    icon: <FaClipboardList />,
    permissions: ["reports-view-self", "reports-view-team", "reports-view-all"],
    priority: 10,
    category: "analytics",
  },

  "access-control": {
    key: "access-control",
    label: "Access Control",
    icon: <FaShieldAlt />,
    permissions: ["settings-manage-permissions"],
    priority: 12,
    category: "admin",
    adminOnly: true,
  },
  "role-management": {
    key: "role-management",
    label: "Role Management",
    icon: <FaUsers />,
    permissions: ["settings-manage-roles"],
    priority: 13,
    category: "admin",
    adminOnly: true,
  },
  "audit-trail": {
    key: "audit-trail",
    label: "Audit Trail",
    icon: <FaClipboardList />,
    permissions: ["audit-view"],
    priority: 14,
    category: "admin",
    adminOnly: true,
  },
  "security-dashboard": {
    key: "security-dashboard",
    label: "Security",
    icon: <FaShieldAlt />,
    permissions: ["audit-view"],
    priority: 15,
    category: "admin",
    adminOnly: true,
  },
  // Role-specific notification pages (accessed via notification bell)
  "admin-notifications": {
    key: "admin-notifications",
    label: "Notifications",
    icon: <FaBell />,
    permissions: ["notifications-view-all"],
    priority: 16,
    category: "core",
    hidden: true, // Hidden from navigation, accessed via bell icon
  },
  "manager-notifications": {
    key: "manager-notifications",
    label: "Notifications",
    icon: <FaBell />,
    permissions: ["notifications-view-team"],
    priority: 17,
    category: "core",
    hidden: true,
  },
  "employee-notifications": {
    key: "employee-notifications",
    label: "Notifications",
    icon: <FaBell />,
    permissions: ["notifications-view-self"],
    priority: 18,
    category: "core",
    hidden: true,
  },
  "client-notifications": {
    key: "client-notifications",
    label: "Notifications",
    icon: <FaBell />,
    permissions: ["notifications-view-self"],
    priority: 19,
    category: "core",
    hidden: true,
  },
  "whatsapp-settings": {
    key: "whatsapp-settings",
    label: "WhatsApp Settings",
    icon: <FaWhatsapp />,
    permissions: ["settings-manage-whatsapp"],
    priority: 20,
    category: "admin",
    adminOnly: true,
  },
};

// Enhanced role-based navigation with fallback support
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
    "access-control",
    "role-management",
    "whatsapp-settings",
  ],
  manager: [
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
  ],
  employee: [
    "dashboard",
    "clients",
    "leads",
    "tasks",
    "calendar",
    "attendance",
    "leaves",
    "payroll",
    "reports",
  ],
  client: ["dashboard", "tasks", "calendar", "reports"],
};

// Role-based styling and indicators
const ROLE_STYLES = {
  admin: {
    headerGradient: "from-red-500 to-pink-500",
    accentColor: "red",
    badgeColor: "bg-red-100 text-red-700",
    navHighlight: "bg-red-500",
  },
  manager: {
    headerGradient: "from-blue-500 to-indigo-500",
    accentColor: "blue",
    badgeColor: "bg-blue-100 text-blue-700",
    navHighlight: "bg-blue-500",
  },
  employee: {
    headerGradient: "from-green-500 to-teal-500",
    accentColor: "green",
    badgeColor: "bg-green-100 text-green-700",
    navHighlight: "bg-green-500",
  },
  client: {
    headerGradient: "from-purple-500 to-pink-500",
    accentColor: "purple",
    badgeColor: "bg-purple-100 text-purple-700",
    navHighlight: "bg-purple-500",
  },
};

// Enhanced permission checking with role-based access levels
function canSeeTab(hasPerm, role, tabKey) {
  const tab = TABS[tabKey];
  if (!tab) return false;

  // Admin-only tabs
  if (tab.adminOnly && role !== "admin") return false;

  // Check if user has any of the required permissions
  if (tab.permissions && tab.permissions.length > 0) {
    return tab.permissions.some((permission) => hasPerm(permission));
  }

  // Fallback to role-based navigation
  return (ROLE_NAV_ITEMS[role] || []).includes(tabKey);
}

// Get access level indicator for a tab
function getTabAccessLevel(hasPerm, tabKey) {
  const tab = TABS[tabKey];
  if (!tab || !tab.permissions) return null;

  if (hasPerm(`${tabKey}-view-all`)) return "all";
  if (hasPerm(`${tabKey}-view-team`)) return "team";
  if (hasPerm(`${tabKey}-view-self`)) return "self";
  return null;
}

// Filter notifications based on user permissions and role
function filterNotificationsByPermissions(notifications, hasPerm, role) {
  if (!notifications || notifications.length === 0) return [];

  return notifications.filter((notification) => {
    // Admin sees all notifications
    if (role === "admin") return true;

    // Check if user has permission to view this type of notification
    const notificationType = notification.type || "general";

    // Role-based filtering
    switch (role) {
      case "manager":
        // Managers see team and self notifications
        return (
          notification.scope === "team" ||
          notification.scope === "self" ||
          notification.targetRole === "manager" ||
          notification.targetRole === "all"
        );

      case "employee":
        // Employees see only self notifications
        return (
          notification.scope === "self" ||
          notification.targetRole === "employee" ||
          notification.targetRole === "all"
        );

      case "client":
        // Clients see only project-related notifications
        return (
          notification.scope === "self" ||
          notification.type === "project" ||
          notification.targetRole === "client" ||
          notification.targetRole === "all"
        );

      default:
        return notification.scope === "self";
    }
  });
}

export default function TopNavbar({ onTabChange }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [showRoleSwitching, setShowRoleSwitching] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showNotificationFilter, setShowNotificationFilter] = useState(false);
  const dropdownRef = useRef(null);
  const quickActionsRef = useRef(null);
  const notificationRef = useRef(null);
  // Separate ref for the user menu to avoid premature closing on mousedown
  const userMenuRef = useRef(null);

  const { user, logout } = useAuth();
  const dispatch = useDispatch();
  const { items: allNotifications } = useSelector((s) => s.notifications);
  const [now, setNow] = useState(new Date());

  // Enhanced permission integration
  const { hasPerm, getAccessLevel, isAdmin, isManager, isEmployee, isClient } =
    usePermissions();
  const userRole = user?.role || "client";
  const roleStyle = ROLE_STYLES[userRole] || ROLE_STYLES.client;

  // Real-time notifications integration
  const {
    connectionStatus,
    lastNotification,
    isConnected,
    requestNotificationPermission,
  } = useRealTimeNotifications();

  // If user is a client, render the client navigation instead
  if (userRole === "client") {
    return <ClientNav onTabChange={onTabChange} activeTab={activeTab} />;
  }

  // Filter notifications based on permissions
  const notifications = filterNotificationsByPermissions(
    allNotifications,
    hasPerm,
    userRole
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      // Close user dropdown only when clicking outside the user menu
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserDropdownOpen(false);
      }
      if (
        quickActionsRef.current &&
        !quickActionsRef.current.contains(event.target)
      ) {
        setShowQuickActions(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotificationFilter(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000 * 30);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    dispatch(fetchNotifications());
    const id = setInterval(() => dispatch(fetchNotifications()), 30000);
    return () => clearInterval(id);
  }, [dispatch]);

  const handleTabClick = (tabName) => {
    setActiveTab(tabName);
    if (onTabChange) {
      onTabChange(tabName);
    }
  };
  const roleLabel = (user?.role || "user").replace(/\b\w/g, (c) =>
    c.toUpperCase()
  );
  const formattedTime = now.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const rawName = user?.name || "User";
  const displayName = rawName.replace(/^System\s+/i, "").trim();
  const avatarLetter = (displayName || "U").slice(0, 1).toUpperCase();

  // Build visible tabs with enhanced permission checking
  const { loading: permsLoading } = usePermissions();

  const visibleTabKeys = permsLoading
    ? ROLE_NAV_ITEMS[userRole] || []
    : Object.keys(TABS)
        .filter((k) => canSeeTab(hasPerm, userRole, k) && !TABS[k].hidden)
        .sort((a, b) => (TABS[a].priority || 999) - (TABS[b].priority || 999));

  const canSeeNotifications = canSeeTab(hasPerm, userRole, "notifications");

  // Get quick actions based on role and permissions
  const getQuickActions = () => {
    const actions = [];

    if (hasPerm("clients-add")) {
      actions.push({
        key: "add-client",
        label: "Add Client",
        icon: <FaPlus />,
        action: () => handleTabClick("clients"),
      });
    }
    if (hasPerm("tasks-add")) {
      actions.push({
        key: "add-task",
        label: "Add Task",
        icon: <FaPlus />,
        action: () => handleTabClick("tasks"),
      });
    }
    if (hasPerm("leads-add")) {
      actions.push({
        key: "add-lead",
        label: "Add Lead",
        icon: <FaPlus />,
        action: () => handleTabClick("leads"),
      });
    }
    if (hasPerm("team-add") && (isAdmin() || isManager())) {
      actions.push({
        key: "add-member",
        label: "Add Team Member",
        icon: <FaUsers />,
        action: () => handleTabClick("team"),
      });
    }
    if (isAdmin()) {
      actions.push({
        key: "role-management",
        label: "Manage Roles",
        icon: <FaShieldAlt />,
        action: () => handleTabClick("role-management"),
      });
    }

    return actions;
  };

  // Handle role switching
  const { updateUser } = useAuth();
  const handleRoleSwitch = (newRole) => {
    if (!newRole || newRole === userRole) {
      return;
    }
    // Optimistically update user role in auth context; usePermissions will refetch based on userRole change
    updateUser((prev) => ({ ...prev, role: newRole }));
    // Optionally, you could call an API here to persist the temporary role switch
    // api.post('/auth/switch-role', { role: newRole }).catch(() => updateUser(prev => prev));
    // Close the modal
    setShowRoleSwitching(false);
  };

  return (
    <>
      <div className="bg-white shadow-sm border-b">
        {/* Top Row: Logo + Title and User Controls */}
        <div className="flex justify-between items-center py-4 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Logo + Title with Role-based styling */}
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-xl bg-gradient-to-r ${roleStyle.headerGradient} flex items-center justify-center text-white text-xl font-bold`}
            >
              <FaBuilding />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">
                Agency Pro
              </h1>
              <div className="flex items-center space-x-2">
                <p className="text-xs text-gray-500">
                  {roleLabel} • {formattedTime}
                </p>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${roleStyle.badgeColor}`}
                >
                  {getAccessLevel("dashboard") || "Limited"}
                </span>
              </div>
            </div>
          </div>

          {/* Enhanced Control Bar */}
          <div className="flex items-center space-x-3">
            {/* Quick Actions Menu */}
            {(isAdmin() || isManager()) && (
              <div className="relative" ref={quickActionsRef}>
                <button
                  onClick={() => setShowQuickActions(!showQuickActions)}
                  className="p-2 rounded-md hover:bg-gray-100 transition-colors"
                  title="Quick Actions"
                >
                  <FaPlus className="text-lg text-gray-600" />
                </button>

                {showQuickActions && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                    <div className="py-2">
                      <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Quick Actions
                      </div>
                      {getQuickActions().map((action) => (
                        <button
                          key={action.key}
                          onClick={() => {
                            action.action();
                            setShowQuickActions(false);
                          }}
                          className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                        >
                          <span className="text-gray-500">{action.icon}</span>
                          <span>{action.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {/* Enhanced Notifications with real-time updates */}
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() =>
                  setShowNotificationFilter(!showNotificationFilter)
                }
                className="relative p-2 rounded-md hover:bg-gray-100 transition-colors"
                title={`Notifications ${isConnected ? "(Live)" : "(Offline)"}`}
              >
                <FaBell
                  className={`text-lg ${
                    isConnected ? "text-green-600" : "text-gray-600"
                  }`}
                />
                {unreadCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 ${roleStyle.navHighlight} text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold animate-pulse`}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
                {/* Connection status indicator */}
                <div
                  className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${
                    connectionStatus === "connected"
                      ? "bg-green-500"
                      : connectionStatus === "connecting"
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                  title={`Connection: ${connectionStatus}`}
                ></div>
              </button>

              {showNotificationFilter && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900">
                        Notifications
                      </h3>
                      <button
                        onClick={() => {
                          // Navigate to role-specific notification page
                          const notificationPage = `${userRole}-notifications`;
                          handleTabClick(notificationPage);
                          setShowNotificationFilter(false);
                        }}
                        className="text-sm text-indigo-600 hover:text-indigo-700"
                      >
                        View All
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-xs text-gray-500">
                        {notifications.length} total • {unreadCount} unread
                      </p>
                      <div className="flex items-center space-x-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            connectionStatus === "connected"
                              ? "bg-green-500"
                              : connectionStatus === "connecting"
                              ? "bg-yellow-500"
                              : "bg-red-500"
                          }`}
                          title={`Connection: ${connectionStatus}`}
                        ></div>
                        <span className="text-xs text-gray-400">
                          {connectionStatus === "connected"
                            ? "Live"
                            : connectionStatus === "connecting"
                            ? "Connecting"
                            : "Offline"}
                        </span>
                      </div>
                    </div>
                    {/* Browser notification permission */}
                    {"Notification" in window &&
                      Notification.permission === "default" && (
                        <button
                          onClick={requestNotificationPermission}
                          className="mt-2 text-xs text-blue-600 hover:text-blue-700 underline"
                        >
                          Enable browser notifications
                        </button>
                      )}
                  </div>

                  <div className="max-h-64 overflow-y-auto">
                    {notifications.slice(0, 5).map((notification, index) => (
                      <div
                        key={notification.id || index}
                        className={`p-3 border-b border-gray-100 hover:bg-gray-50 ${
                          !notification.read ? "bg-blue-50" : ""
                        }`}
                      >
                        <div className="flex items-start space-x-2">
                          <div
                            className={`w-2 h-2 rounded-full mt-2 ${
                              !notification.read
                                ? roleStyle.navHighlight
                                : "bg-gray-300"
                            }`}
                          ></div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {notification.title || "Notification"}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {notification.message || "No message"}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {notification.createdAt
                                ? new Date(
                                    notification.createdAt
                                  ).toLocaleDateString()
                                : "Recent"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}

                    {notifications.length === 0 && (
                      <div className="p-4 text-center text-gray-500">
                        <FaBell className="mx-auto text-2xl mb-2 opacity-50" />
                        <p className="text-sm">No notifications</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Attendance Buttons - Only for employees, managers, and admins */}
            {(userRole === "employee" ||
              userRole === "manager" ||
              userRole === "admin") && (
              <AttendanceButtons className="hidden sm:flex" />
            )}
            {/* Enhanced Role Selector */}
            <div className="relative" ref={dropdownRef}>
              <RoleSelector
                showInHeader={true}
                allowSwitching={isAdmin()}
                onRoleSwitch={() => setShowRoleSwitching(true)}
              />
            </div>
            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                className="p-2 rounded-md hover:bg-gray-100 transition-colors"
                title="User Menu"
              >
                <div
                  className={`w-8 h-8 rounded-full bg-gradient-to-r ${roleStyle.headerGradient} flex items-center justify-center text-white font-bold`}
                >
                  {avatarLetter}
                </div>
              </button>

              {isUserDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200"
                  style={{ zIndex: 9999 }}
                >
                  <div className="py-1">
                    <button
                      onClick={() => {
                        // Navigate to Profile page via TopNavbar and parent Dashboard
                        setIsUserDropdownOpen(false);
                        setActiveTab("profile");
                        if (onTabChange) {
                          onTabChange("profile");
                        } else {
                          console.warn("onTabChange function not available");
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2 transition-colors"
                    >
                      <FaCog className="text-gray-500" />
                      <span>Profile Settings</span>
                    </button>

                    <div className="border-t border-gray-200 my-1"></div>
                    <button
                      onClick={() => {
                        // Log out and return to Login screen
                        setIsUserDropdownOpen(false);
                        try {
                          logout();
                        } catch (error) {
                          console.error("Error during logout:", error);
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-50 flex items-center space-x-2"
                    >
                      <span>↪️</span>
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Navigation Tabs with Role-based Styling */}
        <div className="py-3 border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
              {visibleTabKeys.map((key) => {
                const tab = TABS[key];
                const accessLevel = getTabAccessLevel(hasPerm, key);
                const isActive = activeTab === key;

                return (
                  <NavTab
                    key={key}
                    active={isActive}
                    icon={tab.icon}
                    label={tab.label}
                    accessLevel={accessLevel}
                    category={tab.category}
                    roleStyle={roleStyle}
                    onClick={() => handleTabClick(key)}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Role Switching Modal */}
      <RoleSwitchingModal
        open={showRoleSwitching}
        onClose={() => setShowRoleSwitching(false)}
        onSwitch={handleRoleSwitch}
      />

      {/* Profile/Change Password modals removed in favor of dedicated Profile page */}
    </>
  );
}

function NavTab({
  icon,
  label,
  active = false,
  accessLevel,
  category,
  roleStyle,
  onClick,
}) {
  const getAccessLevelIndicator = () => {
    if (!accessLevel) return null;

    const indicators = {
      all: { color: "bg-green-500", text: "All" },
      team: { color: "bg-blue-500", text: "Team" },
      self: { color: "bg-yellow-500", text: "Self" },
    };

    const indicator = indicators[accessLevel];
    if (!indicator) return null;

    return (
      <span
        className={`ml-1 px-1.5 py-0.5 rounded-full text-xs font-bold text-white ${indicator.color}`}
      >
        {indicator.text.charAt(0)}
      </span>
    );
  };

  const getCategoryStyle = () => {
    const styles = {
      core: "border-l-2 border-blue-400",
      business: "border-l-2 border-green-400",
      management: "border-l-2 border-purple-400",
      hr: "border-l-2 border-orange-400",
      analytics: "border-l-2 border-indigo-400",
      admin: "border-l-2 border-red-400",
    };
    return styles[category] || "";
  };

  return (
    <button
      onClick={onClick}
      className={`nav-tab px-3 py-2 rounded-lg font-medium transition-all duration-200 whitespace-nowrap flex items-center space-x-2 relative ${getCategoryStyle()} ${
        active
          ? `${roleStyle.navHighlight} text-white shadow-md transform scale-105`
          : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 hover:shadow-sm"
      }`}
      title={`${label} - ${
        accessLevel ? `${accessLevel} access` : "Limited access"
      }`}
    >
      <span className="text-sm">{icon}</span>
      <span className="text-sm">{label}</span>
      {getAccessLevelIndicator()}

      {/* Category indicator dot */}
      <div
        className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
          category === "admin"
            ? "bg-red-400"
            : category === "management"
            ? "bg-purple-400"
            : category === "hr"
            ? "bg-orange-400"
            : category === "analytics"
            ? "bg-indigo-400"
            : category === "business"
            ? "bg-green-400"
            : "bg-blue-400"
        } ${active ? "opacity-100" : "opacity-0 group-hover:opacity-50"}`}
      ></div>
    </button>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
      <div className="bg-white w-full max-w-lg p-6 rounded-xl shadow space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
