import React from "react";
import { usePermissions } from "../hooks/usePermissions";

const DashboardOverviewCards = ({ stats, loading, onRefresh }) => {
  const { getAccessLevel } = usePermissions();

  // Get access levels for different resources
  const clientsScope = getAccessLevel("clients");
  const tasksScope = getAccessLevel("tasks");
  const attendanceScope = getAccessLevel("attendance");
  const leadsScope = getAccessLevel("leads");

  // Helper function to get scope-appropriate label
  const getScopeLabel = (resource, scope) => {
    if (scope === "all") return "All";
    if (scope === "team") return "Team";
    if (scope === "self") return "My";
    return "";
  };

  // Helper function to get scope-appropriate color
  const getScopeColor = (scope) => {
    switch (scope) {
      case "all":
        return "from-green-600 to-emerald-600";
      case "team":
        return "from-blue-600 to-sky-600";
      case "self":
        return "from-purple-600 to-indigo-600";
      default:
        return "from-gray-600 to-slate-600";
    }
  };

  const cards = [
    {
      id: "clients",
      title: `${getScopeLabel("clients", clientsScope)} Clients`,
      value: stats.totalClients || 0,
      subtitle: `${clientsScope} access`,
      color: getScopeColor(clientsScope),
      icon: "🏢",
      show: clientsScope !== "none",
      trend: stats.recentActivity?.newClients || 0,
      trendLabel: "new this week",
    },
    {
      id: "activeTasks",
      title: `${getScopeLabel("tasks", tasksScope)} Active Tasks`,
      value: stats.activeTasks || 0,
      subtitle: `${tasksScope} access`,
      color: getScopeColor(tasksScope),
      icon: "📝",
      show: tasksScope !== "none",
      trend: stats.recentActivity?.newTasks || 0,
      trendLabel: "new this week",
    },
    {
      id: "presentToday",
      title: "Present Today",
      value: stats.presentToday || 0,
      subtitle: `${attendanceScope} access`,
      color: getScopeColor(attendanceScope),
      icon: "👥",
      show: attendanceScope !== "none",
      trend: stats.attendanceRate || 0,
      trendLabel: "% attendance rate",
      isTrendPercentage: true,
    },
    {
      id: "completedTasks",
      title: `${getScopeLabel("tasks", tasksScope)} Completed`,
      value: stats.completedTasks || 0,
      subtitle: `${tasksScope} access`,
      color: getScopeColor(tasksScope),
      icon: "✅",
      show: tasksScope !== "none",
      trend: stats.taskCompletionRate || 0,
      trendLabel: "% completion rate",
      isTrendPercentage: true,
    },
  ];

  // Filter cards based on permissions
  const visibleCards = cards.filter((card) => card.show);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="bg-gray-200 rounded-lg h-32 sm:h-36"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with refresh button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Overview</h2>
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

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {visibleCards.map((card) => (
          <DashboardCard key={card.id} {...card} />
        ))}
      </div>

      {/* Performance Summary */}
      {stats.scope && (
        <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="text-sm font-medium text-gray-900 mb-3">
            Performance Summary
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {stats.taskCompletionRate}%
              </div>
              <div className="text-gray-500">Task Completion</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {stats.attendanceRate}%
              </div>
              <div className="text-gray-500">Attendance Rate</div>
            </div>
            {stats.leadConversionRate !== undefined && (
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {stats.leadConversionRate}%
                </div>
                <div className="text-gray-500">Lead Conversion</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DashboardCard = ({
  title,
  value,
  subtitle,
  color,
  icon,
  trend,
  trendLabel,
  isTrendPercentage = false,
}) => {
  return (
    <div
      className={`p-4 sm:p-6 rounded-lg shadow-sm text-white bg-gradient-to-br ${color} relative overflow-hidden`}
    >
      {/* Corner decoration & icon badge */}
      <div className="absolute top-2 right-2 w-14 h-14 bg-white/10 rounded-full pointer-events-none"></div>
      <div className="absolute top-2 right-2 w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white text-xl sm:text-2xl">
        {icon}
      </div>

      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium opacity-90">{title}</div>
        </div>

        <div className="text-2xl sm:text-3xl font-bold mt-2 mb-1">
          {typeof value === "number" ? value.toLocaleString() : value}
        </div>

        <div className="text-xs opacity-80">{subtitle}</div>

        {/* Trend indicator */}
        {trend !== undefined && trend > 0 && (
          <div className="mt-2 text-xs opacity-90 flex items-center">
            <svg
              className="w-3 h-3 mr-1"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z"
                clipRule="evenodd"
              />
            </svg>
            {isTrendPercentage ? `${trend}%` : `+${trend}`} {trendLabel}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardOverviewCards;
