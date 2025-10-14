import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";
import { apiClient } from "../api/client";

const LeaveNotifications = ({ onNotificationClick }) => {
  const { hasPerm } = usePermissions();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const canApprove = hasPerm("leaves-approve");

  useEffect(() => {
    if (canApprove) {
      fetchLeaveNotifications();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canApprove]);

  const fetchLeaveNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await apiClient.get(
        "/leaves?status=pending&limit=5"
      );
      setNotifications(data?.data || []);
    } catch (error) {
      console.error("Error fetching leave notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return `${diffInMinutes} minute${diffInMinutes !== 1 ? "s" : ""} ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours !== 1 ? "s" : ""} ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} day${diffInDays !== 1 ? "s" : ""} ago`;
    }
  };

  const getUrgencyLevel = (leave) => {
    const startDate = new Date(leave.startDate);
    const now = new Date();
    const daysUntilStart = Math.ceil((startDate - now) / (1000 * 60 * 60 * 24));

    if (leave.isEmergency) return "high";
    if (daysUntilStart <= 1) return "high";
    if (daysUntilStart <= 3) return "medium";
    return "low";
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case "high":
        return "border-l-red-500 bg-red-50";
      case "medium":
        return "border-l-yellow-500 bg-yellow-50";
      default:
        return "border-l-blue-500 bg-blue-50";
    }
  };

  if (!hasPerm("leaves-approve")) {
    return null;
  }

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="text-sm text-gray-500 text-center py-4">
        No pending leave requests
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-gray-900 mb-3">
        Pending Leave Requests ({notifications.length})
      </h4>

      {notifications.map((leave) => {
        const urgency = getUrgencyLevel(leave);

        return (
          <div
            key={leave._id}
            className={`border-l-4 p-3 rounded-r-md cursor-pointer hover:shadow-sm transition-shadow ${getUrgencyColor(
              urgency
            )}`}
            onClick={() => onNotificationClick && onNotificationClick(leave)}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">
                  {leave.employeeId?.name}
                </p>
                <p className="text-xs text-gray-600">
                  {leave.leaveType.charAt(0).toUpperCase() +
                    leave.leaveType.slice(1)}{" "}
                  leave • {leave.totalDays} day
                  {leave.totalDays !== 1 ? "s" : ""}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(leave.startDate).toLocaleDateString()} -{" "}
                  {new Date(leave.endDate).toLocaleDateString()}
                </p>
              </div>

              <div className="flex flex-col items-end">
                <span className="text-xs text-gray-500">
                  {formatTimeAgo(leave.appliedDate)}
                </span>

                {urgency === "high" && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 mt-1">
                    Urgent
                  </span>
                )}

                {leave.isEmergency && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 mt-1">
                    Emergency
                  </span>
                )}
              </div>
            </div>

            {leave.reason && (
              <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                {leave.reason.length > 60
                  ? `${leave.reason.substring(0, 60)}...`
                  : leave.reason}
              </p>
            )}
          </div>
        );
      })}

      {notifications.length >= 5 && (
        <div className="text-center pt-2">
          <button
            onClick={() => onNotificationClick && onNotificationClick(null)}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            View all pending requests
          </button>
        </div>
      )}
    </div>
  );
};

export default LeaveNotifications;
