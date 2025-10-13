import React, { useState, useEffect } from "react";
import api from "../api/client";

const AttendanceNotifications = ({ userId, isAdmin = false }) => {
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState({
    lateArrivalAlert: true,
    absenteeAlert: true,
    overtimeAlert: true,
    lowAttendanceAlert: true,
    emailNotifications: false,
    pushNotifications: true,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
    fetchSettings();
  }, [userId]);

  const fetchNotifications = async () => {
    try {
      // Mock notifications for now
      const mockNotifications = [
        {
          id: 1,
          type: "late_arrival",
          title: "Late Arrival Alert",
          message: "You were 15 minutes late today",
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          read: false,
          severity: "warning",
        },
        {
          id: 2,
          type: "low_attendance",
          title: "Attendance Warning",
          message: "Your attendance is below 75% this month",
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000),
          read: false,
          severity: "critical",
        },
        {
          id: 3,
          type: "overtime",
          title: "Overtime Recorded",
          message: "You worked 2 hours overtime yesterday",
          timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000),
          read: true,
          severity: "info",
        },
      ];
      setNotifications(mockNotifications);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  const fetchSettings = async () => {
    try {
      // Mock settings for now
      setSettings((prev) => prev);
    } catch (error) {
      console.error("Failed to fetch notification settings:", error);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === notificationId ? { ...notif, read: true } : notif
        )
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const dismissNotification = (notificationId) => {
    setNotifications((prev) =>
      prev.filter((notif) => notif.id !== notificationId)
    );
  };

  const updateSetting = async (setting, value) => {
    try {
      setLoading(true);
      setSettings((prev) => ({
        ...prev,
        [setting]: value,
      }));

      // Mock API call
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error("Failed to update setting:", error);
    } finally {
      setLoading(false);
    }
  };

  const getNotificationIcon = (type, severity) => {
    const iconClass =
      severity === "critical"
        ? "text-red-500"
        : severity === "warning"
        ? "text-yellow-500"
        : "text-blue-500";

    switch (type) {
      case "late_arrival":
        return (
          <svg
            className={`w-5 h-5 ${iconClass}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "low_attendance":
        return (
          <svg
            className={`w-5 h-5 ${iconClass}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "overtime":
        return (
          <svg
            className={`w-5 h-5 ${iconClass}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return (
          <svg
            className={`w-5 h-5 ${iconClass}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
              clipRule="evenodd"
            />
          </svg>
        );
    }
  };

  const getNotificationBg = (severity, read) => {
    if (read) return "bg-gray-50 border-gray-200";

    switch (severity) {
      case "critical":
        return "bg-red-50 border-red-200";
      case "warning":
        return "bg-yellow-50 border-yellow-200";
      default:
        return "bg-blue-50 border-blue-200";
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Notification Settings */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Notification Settings
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Late Arrival Alerts
              </label>
              <p className="text-xs text-gray-500">
                Get notified when you arrive late
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.lateArrivalAlert}
              onChange={(e) =>
                updateSetting("lateArrivalAlert", e.target.checked)
              }
              disabled={loading}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Low Attendance Warnings
              </label>
              <p className="text-xs text-gray-500">
                Alert when attendance drops below 75%
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.lowAttendanceAlert}
              onChange={(e) =>
                updateSetting("lowAttendanceAlert", e.target.checked)
              }
              disabled={loading}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-700">
                Overtime Notifications
              </label>
              <p className="text-xs text-gray-500">
                Track overtime hours worked
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.overtimeAlert}
              onChange={(e) => updateSetting("overtimeAlert", e.target.checked)}
              disabled={loading}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
            />
          </div>

          {isAdmin && (
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Team Absentee Alerts
                </label>
                <p className="text-xs text-gray-500">
                  Get notified about team member absences
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.absenteeAlert}
                onChange={(e) =>
                  updateSetting("absenteeAlert", e.target.checked)
                }
                disabled={loading}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
            </div>
          )}

          <div className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Email Notifications
                </label>
                <p className="text-xs text-gray-500">
                  Receive notifications via email
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.emailNotifications}
                onChange={(e) =>
                  updateSetting("emailNotifications", e.target.checked)
                }
                disabled={loading}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between mt-3">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Push Notifications
                </label>
                <p className="text-xs text-gray-500">
                  Receive browser push notifications
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.pushNotifications}
                onChange={(e) =>
                  updateSetting("pushNotifications", e.target.checked)
                }
                disabled={loading}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Notifications */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            Recent Notifications
          </h3>
          {unreadCount > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
              {unreadCount} unread
            </span>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <svg
              className="w-12 h-12 text-gray-400 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-5 5v-5zM4 19l5-5 5 5H4z"
              />
            </svg>
            <p className="text-lg font-medium">No notifications</p>
            <p className="text-sm">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 rounded-lg border transition-colors ${getNotificationBg(
                  notification.severity,
                  notification.read
                )}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 mr-3 mt-0.5">
                      {getNotificationIcon(
                        notification.type,
                        notification.severity
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center">
                        <p className="text-sm font-medium text-gray-900">
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full ml-2"></div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-500 mt-2">
                        {formatTimestamp(notification.timestamp)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {!notification.read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="text-xs text-indigo-600 hover:text-indigo-500"
                      >
                        Mark as read
                      </button>
                    )}
                    <button
                      onClick={() => dismissNotification(notification.id)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceNotifications;
