import {
  FaChartLine,
  FaTasks,
  FaCalendarAlt,
  FaClipboardList,
  FaBell,
  FaPlus,
  FaBuilding,
  FaCog,
  FaProjectDiagram,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
} from "react-icons/fa";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { usePermissions } from "../hooks/usePermissions";

// Client-specific navigation configuration
const CLIENT_TABS = {
  dashboard: {
    key: "dashboard",
    label: "Dashboard",
    icon: <FaChartLine />,
    priority: 1,
    description: "Project overview and statistics",
  },
  tasks: {
    key: "tasks",
    label: "Tasks",
    icon: <FaTasks />,
    priority: 2,
    description: "View and manage project tasks",
  },
  calendar: {
    key: "calendar",
    label: "Calendar",
    icon: <FaCalendarAlt />,
    priority: 3,
    description: "Project timeline and deadlines",
  },
  reports: {
    key: "reports",
    label: "Reports",
    icon: <FaClipboardList />,
    priority: 4,
    description: "Project progress and analytics",
  },
  notifications: {
    key: "notifications",
    label: "Notifications",
    icon: <FaBell />,
    priority: 5,
    description: "Project updates and communications",
  },
};

// Client role styling
const CLIENT_STYLE = {
  headerGradient: "from-purple-500 to-pink-500",
  accentColor: "purple",
  badgeColor: "bg-purple-100 text-purple-700",
  navHighlight: "bg-purple-500",
  hoverColor: "hover:bg-purple-50",
};

export default function ClientNav({ onTabChange, activeTab = "dashboard" }) {
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [projectStats, setProjectStats] = useState(null);
  const dropdownRef = useRef(null);
  const quickActionsRef = useRef(null);
  const notificationRef = useRef(null);

  const { user, logout } = useAuth();
  const { hasPerm } = usePermissions();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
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
        setShowNotifications(false);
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

  // Fetch client-specific data
  useEffect(() => {
    fetchClientNotifications();
    fetchProjectStats();

    const interval = setInterval(() => {
      fetchClientNotifications();
      fetchProjectStats();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchClientNotifications = async () => {
    try {
      const response = await fetch("/api/client/notifications?limit=10", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  const fetchProjectStats = async () => {
    try {
      const response = await fetch("/api/client/dashboard", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setProjectStats(data.statistics);
      }
    } catch (error) {
      console.error("Failed to fetch project stats:", error);
    }
  };

  const handleTabClick = (tabName) => {
    if (onTabChange) {
      onTabChange(tabName);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const formattedTime = now.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const displayName = (user?.name || "Client")
    .replace(/^System\s+/i, "")
    .trim();
  const avatarLetter = displayName.slice(0, 1).toUpperCase();

  // Client-specific quick actions
  const getClientQuickActions = () => {
    return [
      {
        key: "request-task",
        label: "Request New Task",
        icon: <FaPlus />,
        action: () => handleTabClick("tasks"),
        description: "Submit a new task request",
      },
      {
        key: "view-projects",
        label: "View Projects",
        icon: <FaProjectDiagram />,
        action: () => handleTabClick("dashboard"),
        description: "See all your projects",
      },
      {
        key: "check-progress",
        label: "Check Progress",
        icon: <FaChartLine />,
        action: () => handleTabClick("reports"),
        description: "View project progress",
      },
    ];
  };

  return (
    <div className="bg-white shadow-sm border-b">
      {/* Top Row: Logo + Title and User Controls */}
      <div className="flex justify-between items-center py-4 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Logo + Title with Client styling */}
        <div className="flex items-center space-x-3">
          <div
            className={`w-10 h-10 rounded-xl bg-gradient-to-r ${CLIENT_STYLE.headerGradient} flex items-center justify-center text-white text-xl font-bold`}
          >
            <FaBuilding />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900">
              Agency Pro - Client Portal
            </h1>
            <div className="flex items-center space-x-2">
              <p className="text-xs text-gray-500">Client • {formattedTime}</p>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-medium ${CLIENT_STYLE.badgeColor}`}
              >
                Project Access
              </span>
            </div>
          </div>
        </div>

        {/* Client Control Bar */}
        <div className="flex items-center space-x-3">
          {/* Project Stats Summary */}
          {projectStats && (
            <div className="hidden md:flex items-center space-x-4 px-3 py-2 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-1 text-sm">
                <FaTasks className="text-blue-500" />
                <span className="font-medium">{projectStats.totalTasks}</span>
                <span className="text-gray-500">tasks</span>
              </div>
              <div className="flex items-center space-x-1 text-sm">
                <FaCheckCircle className="text-green-500" />
                <span className="font-medium">
                  {projectStats.completedTasks}
                </span>
                <span className="text-gray-500">done</span>
              </div>
              {projectStats.pendingApproval > 0 && (
                <div className="flex items-center space-x-1 text-sm">
                  <FaClock className="text-yellow-500" />
                  <span className="font-medium">
                    {projectStats.pendingApproval}
                  </span>
                  <span className="text-gray-500">pending</span>
                </div>
              )}
            </div>
          )}

          {/* Quick Actions Menu */}
          <div className="relative" ref={quickActionsRef}>
            <button
              onClick={() => setShowQuickActions(!showQuickActions)}
              className="p-2 rounded-md hover:bg-gray-100 transition-colors"
              title="Quick Actions"
            >
              <FaPlus className="text-lg text-gray-600" />
            </button>

            {showQuickActions && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Quick Actions
                  </div>
                  {getClientQuickActions().map((action) => (
                    <button
                      key={action.key}
                      onClick={() => {
                        action.action();
                        setShowQuickActions(false);
                      }}
                      className="w-full px-3 py-3 text-left hover:bg-gray-50 flex items-start space-x-3"
                    >
                      <span className="text-purple-500 mt-0.5">
                        {action.icon}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {action.label}
                        </div>
                        <div className="text-xs text-gray-500">
                          {action.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-md hover:bg-gray-100 transition-colors"
              title="Notifications"
            >
              <FaBell className="text-lg text-gray-600" />
              {unreadCount > 0 && (
                <span
                  className={`absolute -top-1 -right-1 ${CLIENT_STYLE.navHighlight} text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold`}
                >
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">
                      Project Updates
                    </h3>
                    <button
                      onClick={() => {
                        handleTabClick("notifications");
                        setShowNotifications(false);
                      }}
                      className="text-sm text-purple-600 hover:text-purple-700"
                    >
                      View All
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {notifications.length} total • {unreadCount} unread
                  </p>
                </div>

                <div className="max-h-64 overflow-y-auto">
                  {notifications.slice(0, 5).map((notification, index) => (
                    <div
                      key={notification.id || index}
                      className={`p-3 border-b border-gray-100 hover:bg-gray-50 ${
                        !notification.isRead ? "bg-purple-50" : ""
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        <div
                          className={`w-2 h-2 rounded-full mt-2 ${
                            !notification.isRead
                              ? CLIENT_STYLE.navHighlight
                              : "bg-gray-300"
                          }`}
                        ></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {notification.title || "Project Update"}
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

          {/* User Menu */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
              className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100 transition-colors"
              title="User Menu"
            >
              <div
                className={`w-8 h-8 rounded-full bg-gradient-to-r ${CLIENT_STYLE.headerGradient} flex items-center justify-center text-white font-bold`}
              >
                {avatarLetter}
              </div>
              <div className="hidden md:block text-left">
                <div className="text-sm font-medium text-gray-900">
                  {displayName}
                </div>
                <div className="text-xs text-gray-500">Client</div>
              </div>
            </button>

            {isUserDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                <div className="py-1">
                  <button
                    onClick={() => {
                      setIsUserDropdownOpen(false);
                      handleTabClick("profile");
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                  >
                    <FaCog className="text-gray-500" />
                    <span>Profile Settings</span>
                  </button>

                  <div className="border-t border-gray-200 my-1"></div>
                  <button
                    onClick={logout}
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

      {/* Client Navigation Tabs */}
      <div className="py-3 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium">
            {Object.values(CLIENT_TABS)
              .sort((a, b) => a.priority - b.priority)
              .map((tab) => (
                <ClientNavTab
                  key={tab.key}
                  active={activeTab === tab.key}
                  icon={tab.icon}
                  label={tab.label}
                  description={tab.description}
                  onClick={() => handleTabClick(tab.key)}
                />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ClientNavTab({ icon, label, description, active = false, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`nav-tab px-4 py-2 rounded-lg font-medium transition-all duration-200 whitespace-nowrap flex items-center space-x-2 relative border-l-2 border-purple-400 ${
        active
          ? `${CLIENT_STYLE.navHighlight} text-white shadow-md transform scale-105`
          : "text-gray-600 hover:text-gray-900 hover:bg-purple-50 hover:shadow-sm"
      }`}
      title={description}
    >
      <span className="text-sm">{icon}</span>
      <span className="text-sm">{label}</span>

      {/* Active indicator */}
      <div
        className={`absolute -top-1 -right-1 w-2 h-2 rounded-full bg-purple-400 ${
          active ? "opacity-100" : "opacity-0"
        }`}
      ></div>
    </button>
  );
}
