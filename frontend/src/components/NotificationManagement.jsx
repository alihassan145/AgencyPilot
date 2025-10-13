import React, { useState, useEffect } from "react";
import {
  FaBell,
  FaSearch,
  FaFilter,
  FaArchive,
  FaCog,
  FaChartBar,
  FaTrash,
  FaCheck,
  FaTimes,
  FaEye,
  FaEyeSlash,
} from "react-icons/fa";
import api from "../api/client";

export default function NotificationManagement() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    priority: "",
    unreadOnly: false,
    search: "",
    archived: false,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });
  const [selectedNotifications, setSelectedNotifications] = useState([]);
  const [showPreferences, setShowPreferences] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [metadata, setMetadata] = useState({
    types: [],
    categories: [],
    priorities: [],
  });

  useEffect(() => {
    fetchNotifications();
    fetchMetadata();
  }, [filters, pagination.page]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        ...filters,
        page: pagination.page,
        limit: pagination.limit,
      });

      const response = await api.get(`/notifications?${params}`);
      setNotifications(response.data.items || []);
      setPagination((prev) => ({
        ...prev,
        ...response.data.pagination,
      }));
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const response = await api.get("/notifications/metadata");
      setMetadata(response.data);
    } catch (error) {
      console.error("Error fetching metadata:", error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await api.post(`/notifications/${notificationId}/mark-read`);
      fetchNotifications();
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.post("/notifications/mark-read");
      fetchNotifications();
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const handleArchiveSelected = async () => {
    if (selectedNotifications.length === 0) return;

    try {
      await api.post("/notifications/archive", {
        notificationIds: selectedNotifications,
      });
      setSelectedNotifications([]);
      fetchNotifications();
    } catch (error) {
      console.error("Error archiving notifications:", error);
    }
  };

  const handleSelectNotification = (notificationId) => {
    setSelectedNotifications((prev) => {
      if (prev.includes(notificationId)) {
        return prev.filter((id) => id !== notificationId);
      } else {
        return [...prev, notificationId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedNotifications.length === notifications.length) {
      setSelectedNotifications([]);
    } else {
      setSelectedNotifications(notifications.map((n) => n._id));
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "urgent":
        return "text-red-600 bg-red-50";
      case "high":
        return "text-orange-600 bg-orange-50";
      case "medium":
        return "text-yellow-600 bg-yellow-50";
      case "low":
        return "text-green-600 bg-green-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "error":
        return "❌";
      case "warning":
        return "⚠️";
      case "success":
        return "✅";
      case "info":
        return "ℹ️";
      case "reminder":
        return "⏰";
      case "approval":
        return "👍";
      case "update":
        return "🔄";
      case "alert":
        return "🚨";
      case "announcement":
        return "📢";
      default:
        return "📝";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <FaBell className="text-2xl text-blue-600" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Notification Management
            </h2>
            <p className="text-sm text-gray-600">
              Manage your notifications and preferences
            </p>
          </div>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowAnalytics(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 flex items-center space-x-2"
          >
            <FaChartBar />
            <span>Analytics</span>
          </button>
          <button
            onClick={() => setShowPreferences(true)}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 flex items-center space-x-2"
          >
            <FaCog />
            <span>Preferences</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search notifications..."
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange("type", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              {metadata.types.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange("category", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {metadata.categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Priority
            </label>
            <select
              value={filters.priority}
              onChange={(e) => handleFilterChange("priority", e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Priorities</option>
              {metadata.priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={
                filters.unreadOnly
                  ? "unread"
                  : filters.archived
                  ? "archived"
                  : "all"
              }
              onChange={(e) => {
                const value = e.target.value;
                handleFilterChange("unreadOnly", value === "unread");
                handleFilterChange("archived", value === "archived");
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All</option>
              <option value="unread">Unread Only</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() =>
                setFilters({
                  type: "",
                  category: "",
                  priority: "",
                  unreadOnly: false,
                  search: "",
                  archived: false,
                })
              }
              className="w-full px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 flex items-center justify-center space-x-2"
            >
              <FaTimes />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedNotifications.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-blue-700">
              {selectedNotifications.length} notification(s) selected
            </span>
            <div className="flex space-x-2">
              <button
                onClick={handleArchiveSelected}
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 flex items-center space-x-1"
              >
                <FaArchive />
                <span>Archive Selected</span>
              </button>
              <button
                onClick={() => setSelectedNotifications([])}
                className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Actions Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={handleSelectAll}
            className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 flex items-center space-x-2"
          >
            <input
              type="checkbox"
              checked={
                selectedNotifications.length === notifications.length &&
                notifications.length > 0
              }
              onChange={() => {}}
              className="rounded"
            />
            <span>Select All</span>
          </button>
          <button
            onClick={handleMarkAllAsRead}
            className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center space-x-2"
          >
            <FaCheck />
            <span>Mark All Read</span>
          </button>
        </div>

        <div className="text-sm text-gray-600">
          Showing {notifications.length} of {pagination.total} notifications
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <FaBell className="mx-auto text-4xl mb-4 opacity-50" />
            <p>No notifications found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`p-4 hover:bg-gray-50 ${
                  !notification.read ? "bg-blue-50" : ""
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    checked={selectedNotifications.includes(notification._id)}
                    onChange={() => handleSelectNotification(notification._id)}
                    className="mt-1 rounded"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">
                          {getCategoryIcon(notification.category)}
                        </span>
                        <h3
                          className={`font-medium ${
                            !notification.read
                              ? "text-gray-900"
                              : "text-gray-700"
                          }`}
                        >
                          {notification.title}
                        </h3>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(
                            notification.priority
                          )}`}
                        >
                          {notification.priority}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-500">
                          {notification.timeAgo ||
                            new Date(
                              notification.createdAt
                            ).toLocaleDateString()}
                        </span>
                        {!notification.read && (
                          <button
                            onClick={() => handleMarkAsRead(notification._id)}
                            className="text-blue-600 hover:text-blue-800 p-1"
                            title="Mark as read"
                          >
                            <FaEye />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 mt-1">
                      {notification.message}
                    </p>

                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                      <span>Type: {notification.type}</span>
                      <span>Category: {notification.category}</span>
                      {notification.metadata?.tags &&
                        notification.metadata.tags.length > 0 && (
                          <span>
                            Tags: {notification.metadata.tags.join(", ")}
                          </span>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.pages}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page - 1 }))
              }
              disabled={pagination.page === 1}
              className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() =>
                setPagination((prev) => ({ ...prev, page: prev.page + 1 }))
              }
              disabled={pagination.page === pagination.pages}
              className="px-3 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Preferences Modal */}
      {showPreferences && (
        <NotificationPreferences onClose={() => setShowPreferences(false)} />
      )}

      {/* Analytics Modal */}
      {showAnalytics && (
        <NotificationAnalytics onClose={() => setShowAnalytics(false)} />
      )}
    </div>
  );
}

// Notification Preferences Component
function NotificationPreferences({ onClose }) {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await api.get("/notifications/preferences");
      setPreferences(response.data);
    } catch (error) {
      console.error("Error fetching preferences:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await api.put("/notifications/preferences", preferences);
      onClose();
    } catch (error) {
      console.error("Error saving preferences:", error);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <div className="text-center">Loading preferences...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Notification Preferences</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <FaTimes />
          </button>
        </div>

        {preferences && (
          <div className="space-y-6">
            {/* Global Delivery Methods */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">
                Delivery Methods
              </h4>
              <div className="space-y-2">
                {Object.entries(preferences.deliveryMethods).map(
                  ([method, enabled]) => (
                    <label key={method} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) =>
                          setPreferences((prev) => ({
                            ...prev,
                            deliveryMethods: {
                              ...prev.deliveryMethods,
                              [method]: e.target.checked,
                            },
                          }))
                        }
                        className="mr-2 rounded"
                      />
                      <span className="capitalize">
                        {method.replace(/([A-Z])/g, " $1")}
                      </span>
                    </label>
                  )
                )}
              </div>
            </div>

            {/* Type-specific Preferences */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">
                Notification Types
              </h4>
              <div className="space-y-4">
                {Object.entries(preferences.typePreferences).map(
                  ([type, prefs]) => (
                    <div
                      key={type}
                      className="border border-gray-200 rounded-lg p-4"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium capitalize">{type}</span>
                        <input
                          type="checkbox"
                          checked={prefs.enabled}
                          onChange={(e) =>
                            setPreferences((prev) => ({
                              ...prev,
                              typePreferences: {
                                ...prev.typePreferences,
                                [type]: {
                                  ...prev.typePreferences[type],
                                  enabled: e.target.checked,
                                },
                              },
                            }))
                          }
                          className="rounded"
                        />
                      </div>
                      {prefs.enabled && (
                        <div className="space-y-2 text-sm">
                          <div>
                            <label className="block text-gray-600 mb-1">
                              Priority Filter
                            </label>
                            <select
                              value={prefs.priority}
                              onChange={(e) =>
                                setPreferences((prev) => ({
                                  ...prev,
                                  typePreferences: {
                                    ...prev.typePreferences,
                                    [type]: {
                                      ...prev.typePreferences[type],
                                      priority: e.target.value,
                                    },
                                  },
                                }))
                              }
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                            >
                              <option value="all">All Priorities</option>
                              <option value="high">High & Urgent Only</option>
                              <option value="urgent">Urgent Only</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Quiet Hours */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Quiet Hours</h4>
              <div className="space-y-3">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={preferences.quietHours.enabled}
                    onChange={(e) =>
                      setPreferences((prev) => ({
                        ...prev,
                        quietHours: {
                          ...prev.quietHours,
                          enabled: e.target.checked,
                        },
                      }))
                    }
                    className="mr-2 rounded"
                  />
                  <span>Enable quiet hours</span>
                </label>

                {preferences.quietHours.enabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={preferences.quietHours.startTime}
                        onChange={(e) =>
                          setPreferences((prev) => ({
                            ...prev,
                            quietHours: {
                              ...prev.quietHours,
                              startTime: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={preferences.quietHours.endTime}
                        onChange={(e) =>
                          setPreferences((prev) => ({
                            ...prev,
                            quietHours: {
                              ...prev.quietHours,
                              endTime: e.target.value,
                            },
                          }))
                        }
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end space-x-3 mt-6 pt-6 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}

// Notification Analytics Component
function NotificationAnalytics({ onClose }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await api.get("/notifications/analytics");
      setAnalytics(response.data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <div className="text-center">Loading analytics...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Notification Analytics</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <FaTimes />
          </button>
        </div>

        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-600">
                {analytics.summary.total}
              </div>
              <div className="text-sm text-blue-700">Total Notifications</div>
            </div>

            <div className="bg-yellow-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-yellow-600">
                {analytics.summary.unread}
              </div>
              <div className="text-sm text-yellow-700">Unread</div>
            </div>

            <div className="bg-green-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-600">
                {analytics.analytics.readRate?.toFixed(1) || 0}%
              </div>
              <div className="text-sm text-green-700">Read Rate</div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-gray-600">
                {analytics.summary.archived}
              </div>
              <div className="text-sm text-gray-700">Archived</div>
            </div>
          </div>
        )}

        <div className="flex justify-end mt-6 pt-6 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
