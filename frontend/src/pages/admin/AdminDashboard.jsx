import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchDashboardStats,
  fetchRecentActivities,
  fetchTeamPerformance,
  refreshStats,
} from "../../store/dashboardSlice";
import { usePermissions } from "../../hooks/usePermissions";
import DashboardOverviewCards from "../../components/DashboardOverviewCards";
import DashboardProgressCharts from "../../components/DashboardProgressCharts";
import DashboardRecentActivity from "../../components/DashboardRecentActivity";
import DashboardAttendanceSummary from "../../components/DashboardAttendanceSummary";

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const {
    stats,
    recentActivities,
    teamPerformance,
    loading,
    activitiesLoading,
    performanceLoading,
    lastUpdated,
  } = useSelector((s) => s.dashboard);

  const { anyPerm, getAccessLevel, isAdmin, isManager } = usePermissions();

  const canViewDashboard = anyPerm([
    "dashboard-view-all",
    "dashboard-view-team",
    "dashboard-view-self",
  ]);

  // Get access levels for scope-based filtering
  const dashboardScope = getAccessLevel("dashboard");

  const [autoRefresh, setAutoRefresh] = useState(true);

  // Initial data fetch
  useEffect(() => {
    if (canViewDashboard) {
      dispatch(fetchDashboardStats());
      dispatch(fetchRecentActivities(10));
      dispatch(fetchTeamPerformance());
    }
  }, [dispatch, canViewDashboard]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    if (!autoRefresh || !canViewDashboard) return;

    const interval = setInterval(() => {
      dispatch(fetchDashboardStats());
      dispatch(fetchRecentActivities(10));
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [dispatch, autoRefresh, canViewDashboard]);

  // Manual refresh handler
  const handleRefresh = () => {
    if (canViewDashboard) {
      dispatch(refreshStats());
      dispatch(fetchDashboardStats());
      dispatch(fetchRecentActivities(10));
      dispatch(fetchTeamPerformance());
    }
  };

  // Don't render if no dashboard permissions
  if (!canViewDashboard) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="bg-white border rounded-xl p-6 text-center">
          <div className="text-5xl mb-2">🔒</div>
          <div className="text-lg font-semibold">Access Denied</div>
          <div className="text-gray-600 mt-1">
            You do not have permission to view the dashboard.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-8">
      <div className="space-y-6 sm:space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Welcome back,{" "}
              {isAdmin() ? "Admin" : isManager() ? "Manager" : "User"}!
            </h1>
            <p className="text-gray-600 mt-1 text-base sm:text-lg">
              Here's what's happening with your agency today.
            </p>
            {lastUpdated && (
              <p className="text-sm text-gray-500 mt-1">
                Last updated: {new Date(lastUpdated).toLocaleTimeString()}
              </p>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-3">
            {/* Auto-refresh toggle */}
            <label className="flex items-center space-x-2 text-sm">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-gray-700">Auto-refresh</span>
            </label>

            {/* Access Level Indicator */}
            {dashboardScope && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  dashboardScope === "all"
                    ? "bg-green-100 text-green-700"
                    : dashboardScope === "team"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-yellow-100 text-yellow-700"
                }`}
              >
                {dashboardScope.toUpperCase()} Access
              </span>
            )}
          </div>
        </div>

        {/* Overview Cards */}
        <DashboardOverviewCards
          stats={stats}
          loading={loading}
          onRefresh={handleRefresh}
        />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Charts and Performance */}
          <div className="lg:col-span-2 space-y-6">
            <DashboardProgressCharts
              stats={stats}
              recentActivities={recentActivities}
              loading={loading}
            />
          </div>

          {/* Right Column - Activity and Attendance */}
          <div className="space-y-6">
            <DashboardRecentActivity
              activities={recentActivities}
              loading={activitiesLoading}
              onRefresh={() => dispatch(fetchRecentActivities(10))}
            />

            <DashboardAttendanceSummary stats={stats} loading={loading} />
          </div>
        </div>

        {/* Team Performance Section */}
        {(isAdmin() || isManager()) && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Team Performance
              </h3>
              <button
                onClick={() => dispatch(fetchTeamPerformance())}
                className="text-sm text-indigo-600 hover:text-indigo-500"
              >
                Refresh
              </button>
            </div>

            {performanceLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse bg-gray-200 rounded-lg h-24"
                  ></div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teamPerformance.map((member) => (
                  <TeamMember key={member._id} {...member} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TeamMember({ name, role, progress, tasks, avatar }) {
  return (
    <div className="p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 font-semibold">
          {avatar}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-gray-900 truncate">{name}</div>
          <div className="text-xs text-gray-500">{role}</div>
        </div>
      </div>
      <div className="mt-3">
        <div className="h-2 bg-gray-100 rounded-full">
          <div
            className="h-2 bg-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="text-xs text-gray-500 mt-1">{tasks} tasks</div>
      </div>
    </div>
  );
}
