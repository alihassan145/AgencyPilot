import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchDashboardStats,
  fetchRecentActivities,
  refreshStats,
} from "../../store/dashboardSlice";
import { usePermissions } from "../../hooks/usePermissions";
import DashboardOverviewCards from "../../components/DashboardOverviewCards";
import DashboardProgressCharts from "../../components/DashboardProgressCharts";
import DashboardRecentActivity from "../../components/DashboardRecentActivity";
import DashboardAttendanceSummary from "../../components/DashboardAttendanceSummary";

export default function EmployeeDashboard() {
  const dispatch = useDispatch();
  const { stats, recentActivities, loading, activitiesLoading, lastUpdated } =
    useSelector((s) => s.dashboard);

  const { anyPerm, getAccessLevel } = usePermissions();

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
              Welcome back!
            </h1>
            <p className="text-gray-600 mt-1 text-base sm:text-lg">
              Here's your personal overview and activity.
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

        {/* Personal Tasks Summary */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            My Tasks Summary
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {stats.activeTasks || 0}
              </div>
              <div className="text-sm text-gray-500">Active Tasks</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {stats.completedTasks || 0}
              </div>
              <div className="text-sm text-gray-500">Completed Tasks</div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {stats.taskCompletionRate || 0}%
              </div>
              <div className="text-sm text-gray-500">Completion Rate</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
