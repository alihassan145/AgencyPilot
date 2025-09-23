import { useState, useEffect } from "react";
import {
  FaBell,
  FaFilter,
  FaSearch,
  FaSpinner,
  FaExclamationTriangle,
  FaCheckCircle,
  FaInfoCircle,
  FaProjectDiagram,
  FaTasks,
  FaCalendarAlt,
  FaEye,
  FaEyeSlash,
  FaTimes,
} from "react-icons/fa";

export default function ClientNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    unreadOnly: false,
    search: "",
  });
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [filters]);

  const fetchNotifications = async (append = false) => {
    try {
      if (!append) setLoading(true);
      else setLoadingMore(true);

      const queryParams = new URLSearchParams({
        limit: "20",
        skip: append ? notifications.length.toString() : "0",
        unreadOnly: filters.unreadOnly.toString(),
      });

      if (filters.search) {
        queryParams.append("search", filters.search);
      }

      const response = await fetch(`/api/client/notifications?${queryParams}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch notifications");
      }

      const data = await response.json();

      if (append) {
        setNotifications((prev) => [...prev, ...data.notifications]);
      } else {
        setNotifications(data.notifications);
      }

      setUnreadCount(data.unreadCount);
      setHasMore(data.hasMore);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const markAsRead = async (notificationId) => {
    try {
      const response = await fetch(
        `/api/client/notifications/${notificationId}/read`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notif) =>
            notif.id === notificationId ? { ...notif, isRead: true } : notif
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await fetch("/api/client/notifications/mark-all-read", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, isRead: true }))
        );
        setUnreadCount(0);
      }
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      task: <FaTasks className="text-blue-500" />,
      project: <FaProjectDiagram className="text-purple-500" />,
      deadline: <FaCalendarAlt className="text-red-500" />,
      approval: <FaCheckCircle className="text-green-500" />,
      info: <FaInfoCircle className="text-gray-500" />,
    };
    return icons[type] || icons.info;
  };

  const getNotificationTypeColor = (type) => {
    const colors = {
      task: "border-blue-200 bg-blue-50",
      project: "border-purple-200 bg-purple-50",
      deadline: "border-red-200 bg-red-50",
      approval: "border-green-200 bg-green-50",
      info: "border-gray-200 bg-gray-50",
    };
    return colors[type] || colors.info;
  };

  const clearFilters = () => {
    setFilters({
      unreadOnly: false,
      search: "",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-purple-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading your notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              <FaBell className="mr-3 text-purple-500" />
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 bg-purple-500 text-white text-sm px-2 py-1 rounded-full">
                  {unreadCount}
                </span>
              )}
            </h1>
            <p className="text-gray-600 mt-2">
              Stay updated with your project communications and updates
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 flex items-center space-x-2"
            >
              <FaCheckCircle />
              <span>Mark All Read</span>
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <FaFilter className="text-gray-400" />
              <span className="text-sm font-medium text-gray-700">
                Filters:
              </span>
            </div>

            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={filters.unreadOnly}
                onChange={(e) =>
                  handleFilterChange("unreadOnly", e.target.checked)
                }
                className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              />
              <span className="text-sm text-gray-700">Unread only</span>
            </label>

            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search notifications..."
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                className="border border-gray-300 rounded-md pl-10 pr-4 py-2 text-sm w-64"
              />
            </div>

            {(filters.unreadOnly || filters.search) && (
              <button
                onClick={clearFilters}
                className="text-sm text-purple-600 hover:text-purple-700 flex items-center space-x-1"
              >
                <FaTimes />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {error ? (
            <div className="p-6 text-center">
              <FaExclamationTriangle className="text-4xl text-red-500 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Failed to load notifications: {error}
              </p>
              <button
                onClick={() => fetchNotifications()}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                Try Again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-12 text-center">
              <FaBell className="text-6xl text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No notifications
              </h3>
              <p className="text-gray-600">
                {filters.unreadOnly || filters.search
                  ? "No notifications match your current filters"
                  : "You're all caught up! No new notifications."}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-200">
                {notifications.map((notification, index) => (
                  <NotificationCard
                    key={notification.id || index}
                    notification={notification}
                    onMarkAsRead={markAsRead}
                  />
                ))}
              </div>

              {/* Load More Button */}
              {hasMore && (
                <div className="p-6 border-t border-gray-200 text-center">
                  <button
                    onClick={() => fetchNotifications(true)}
                    disabled={loadingMore}
                    className="px-6 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 flex items-center space-x-2 mx-auto"
                  >
                    {loadingMore && <FaSpinner className="animate-spin" />}
                    <span>{loadingMore ? "Loading..." : "Load More"}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function NotificationCard({ notification, onMarkAsRead }) {
  const [expanded, setExpanded] = useState(false);

  const handleMarkAsRead = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      task: <FaTasks className="text-blue-500" />,
      project: <FaProjectDiagram className="text-purple-500" />,
      deadline: <FaCalendarAlt className="text-red-500" />,
      approval: <FaCheckCircle className="text-green-500" />,
      info: <FaInfoCircle className="text-gray-500" />,
    };
    return icons[type] || icons.info;
  };

  const getNotificationTypeColor = (type) => {
    const colors = {
      task: "border-blue-200 bg-blue-50",
      project: "border-purple-200 bg-purple-50",
      deadline: "border-red-200 bg-red-50",
      approval: "border-green-200 bg-green-50",
      info: "border-gray-200 bg-gray-50",
    };
    return colors[type] || colors.info;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInHours < 48) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div
      className={`p-6 hover:bg-gray-50 transition-colors ${
        !notification.isRead ? "bg-purple-50 border-l-4 border-purple-400" : ""
      }`}
    >
      <div className="flex items-start space-x-4">
        {/* Icon */}
        <div className="flex-shrink-0 mt-1">
          {getNotificationIcon(notification.type)}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h3
                  className={`text-sm font-medium ${
                    !notification.isRead ? "text-gray-900" : "text-gray-700"
                  }`}
                >
                  {notification.title || "Notification"}
                </h3>
                {!notification.isRead && (
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                )}
              </div>

              <p
                className={`text-sm ${
                  !notification.isRead ? "text-gray-700" : "text-gray-600"
                } ${expanded ? "" : "line-clamp-2"}`}
              >
                {notification.message || "No message content"}
              </p>

              {notification.message && notification.message.length > 100 && (
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="text-xs text-purple-600 hover:text-purple-700 mt-1"
                >
                  {expanded ? "Show less" : "Show more"}
                </button>
              )}

              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                <span>{formatDate(notification.createdAt)}</span>

                {notification.type && (
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getNotificationTypeColor(
                      notification.type
                    )}`}
                  >
                    {notification.type.charAt(0).toUpperCase() +
                      notification.type.slice(1)}
                  </span>
                )}

                {notification.projectName && (
                  <div className="flex items-center space-x-1">
                    <FaProjectDiagram />
                    <span>{notification.projectName}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2 ml-4">
              {!notification.isRead && (
                <button
                  onClick={handleMarkAsRead}
                  className="p-1 text-gray-400 hover:text-purple-600 rounded"
                  title="Mark as read"
                >
                  <FaEye />
                </button>
              )}

              <button
                onClick={() => setExpanded(!expanded)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
                title={expanded ? "Collapse" : "Expand"}
              >
                {expanded ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>
          </div>

          {/* Additional Details */}
          {expanded && notification.details && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <h4 className="text-xs font-medium text-gray-700 mb-2">
                Additional Details:
              </h4>
              <div className="text-xs text-gray-600 space-y-1">
                {Object.entries(notification.details).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="font-medium">
                      {key
                        .replace(/([A-Z])/g, " $1")
                        .replace(/^./, (str) => str.toUpperCase())}
                      :
                    </span>
                    <span>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
