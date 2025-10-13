import React from "react";

const DashboardRecentActivity = ({ activities, loading, onRefresh }) => {
  const getActivityIcon = (action) => {
    const iconMap = {
      login: "🔐",
      logout: "↪️",
      task_created: "📋",
      task_assigned: "📋",
      task_completed: "✅",
      task_updated: "📝",
      client_created: "🏢",
      client_updated: "🏢",
      report_submitted: "📄",
      report_approved: "✅",
      leave_requested: "🏖️",
      team_member_added: "👥",
      lead_created: "🎯",
      lead_converted: "💰",
      attendance_checkin: "⏰",
      attendance_checkout: "🏃‍♂️",
    };
    return iconMap[action] || "📄";
  };

  const getActivityColor = (action) => {
    const colorMap = {
      login: "text-green-600 bg-green-100",
      logout: "text-gray-600 bg-gray-100",
      task_completed: "text-green-600 bg-green-100",
      task_created: "text-blue-600 bg-blue-100",
      task_updated: "text-yellow-600 bg-yellow-100",
      client_created: "text-purple-600 bg-purple-100",
      report_approved: "text-green-600 bg-green-100",
      leave_requested: "text-orange-600 bg-orange-100",
      lead_converted: "text-green-600 bg-green-100",
      attendance_checkin: "text-blue-600 bg-blue-100",
      attendance_checkout: "text-gray-600 bg-gray-100",
    };
    return colorMap[action] || "text-gray-600 bg-gray-100";
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;

    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Recent Activity
          </h3>
          <div className="animate-pulse bg-gray-200 h-8 w-20 rounded"></div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse flex items-center space-x-3">
              <div className="bg-gray-200 rounded-full h-10 w-10"></div>
              <div className="flex-1 space-y-2">
                <div className="bg-gray-200 h-4 w-3/4 rounded"></div>
                <div className="bg-gray-200 h-3 w-1/2 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        <button
          onClick={onRefresh}
          className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          <svg
            className="w-4 h-4 mr-1.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Refresh
        </button>
      </div>

      {activities.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-4xl mb-2">📊</div>
          <div className="text-gray-500">No recent activity</div>
          <div className="text-sm text-gray-400 mt-1">
            Activity will appear here as team members work
          </div>
        </div>
      ) : (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {activities.map((activity) => (
            <div key={activity._id} className="flex items-start space-x-3 py-2">
              {/* Activity Icon */}
              <div
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${getActivityColor(
                  activity.action
                )}`}
              >
                <span className="text-lg">
                  {getActivityIcon(activity.action)}
                </span>
              </div>

              {/* Activity Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {activity.description}
                  </p>
                  <div className="flex-shrink-0 text-xs text-gray-500">
                    {formatTimeAgo(activity.createdAt)}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-gray-500">
                    {activity.user?.name || "System"}
                  </p>

                  {/* Activity Type Badge */}
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      activity.type === "task"
                        ? "bg-blue-100 text-blue-800"
                        : activity.type === "attendance"
                        ? "bg-green-100 text-green-800"
                        : activity.type === "client"
                        ? "bg-purple-100 text-purple-800"
                        : activity.type === "lead"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {activity.type}
                  </span>
                </div>

                {/* Additional metadata if available */}
                {activity.metadata && (
                  <div className="mt-2 text-xs text-gray-400">
                    {activity.metadata.status && (
                      <span className="mr-2">
                        Status: {activity.metadata.status}
                      </span>
                    )}
                    {activity.metadata.taskId && (
                      <span>Task ID: {activity.metadata.taskId.slice(-6)}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View All Link */}
      {activities.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <button className="text-sm text-indigo-600 hover:text-indigo-500 font-medium">
            View all activity →
          </button>
        </div>
      )}
    </div>
  );
};

export default DashboardRecentActivity;
