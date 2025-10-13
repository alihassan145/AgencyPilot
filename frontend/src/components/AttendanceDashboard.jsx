import React, { useState, useEffect } from "react";
import api from "../api/client";

const AttendanceDashboard = ({ isAdmin = false, isManager = false }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState("week");

  useEffect(() => {
    fetchDashboardData();
    fetchAlerts();
  }, [selectedPeriod]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch team stats if admin/manager
      if (isAdmin || isManager) {
        const teamResponse = await api.get("/attendance/stats/team");
        const monthlyResponse = await api.get("/attendance/stats/monthly");

        setDashboardData({
          team: teamResponse.data.data,
          monthly: monthlyResponse.data.data,
        });
      } else {
        // Fetch personal stats for employees
        const monthlyResponse = await api.get("/attendance/stats/monthly");
        setDashboardData({
          monthly: monthlyResponse.data.data,
        });
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      if (isAdmin || isManager) {
        const response = await api.get("/attendance/alerts");
        setAlerts(response.data.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch alerts:", error);
    }
  };

  const getAttendanceColor = (percentage) => {
    if (percentage >= 75) return "text-green-600 bg-green-50 border-green-200";
    if (percentage >= 50)
      return "text-yellow-600 bg-yellow-50 border-yellow-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getAttendanceStatus = (percentage) => {
    if (percentage >= 75) return { label: "Excellent", color: "green" };
    if (percentage >= 50)
      return { label: "Needs Improvement", color: "yellow" };
    return { label: "Critical", color: "red" };
  };

  const AttendanceChart = ({ data, title }) => {
    if (!data) return null;

    const { presentDays, totalDays, lateDays, absentDays } = data;
    const attendancePercentage =
      totalDays > 0 ? (presentDays / totalDays) * 100 : 0;
    const status = getAttendanceStatus(attendancePercentage);

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">{title}</h3>

        {/* Circular Progress */}
        <div className="flex items-center justify-center mb-6">
          <div className="relative w-32 h-32">
            <svg
              className="w-32 h-32 transform -rotate-90"
              viewBox="0 0 120 120"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                stroke="#e5e7eb"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="60"
                cy="60"
                r="50"
                stroke={
                  status.color === "green"
                    ? "#10b981"
                    : status.color === "yellow"
                    ? "#f59e0b"
                    : "#ef4444"
                }
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${(attendancePercentage / 100) * 314} 314`}
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {attendancePercentage.toFixed(1)}%
                </div>
                <div
                  className={`text-xs font-medium ${
                    status.color === "green"
                      ? "text-green-600"
                      : status.color === "yellow"
                      ? "text-yellow-600"
                      : "text-red-600"
                  }`}
                >
                  {status.label}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-xl font-bold text-green-900">
              {presentDays}
            </div>
            <div className="text-xs text-green-600">Present Days</div>
          </div>
          <div className="text-center p-3 bg-yellow-50 rounded-lg">
            <div className="text-xl font-bold text-yellow-900">{lateDays}</div>
            <div className="text-xs text-yellow-600">Late Days</div>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <div className="text-xl font-bold text-red-900">{absentDays}</div>
            <div className="text-xs text-red-600">Absent Days</div>
          </div>
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-xl font-bold text-blue-900">{totalDays}</div>
            <div className="text-xs text-blue-600">Total Days</div>
          </div>
        </div>
      </div>
    );
  };

  const AlertCard = ({ alert, onDismiss }) => {
    const getAlertIcon = (type) => {
      switch (type) {
        case "critical":
          return (
            <svg
              className="w-5 h-5 text-red-500"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
          );
        case "warning":
          return (
            <svg
              className="w-5 h-5 text-yellow-500"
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
        default:
          return (
            <svg
              className="w-5 h-5 text-blue-500"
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

    const getAlertBg = (type) => {
      switch (type) {
        case "critical":
          return "bg-red-50 border-red-200";
        case "warning":
          return "bg-yellow-50 border-yellow-200";
        default:
          return "bg-blue-50 border-blue-200";
      }
    };

    return (
      <div className={`p-4 rounded-lg border ${getAlertBg(alert.type)}`}>
        <div className="flex items-start justify-between">
          <div className="flex items-start">
            <div className="flex-shrink-0 mr-3 mt-0.5">
              {getAlertIcon(alert.type)}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">
                {alert.message}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                Attendance: {alert.attendancePercentage?.toFixed(1)}%
              </p>
            </div>
          </div>
          {onDismiss && (
            <button
              onClick={() => onDismiss(alert)}
              className="flex-shrink-0 ml-3 text-gray-400 hover:text-gray-600"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-lg shadow p-6">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="space-y-3">
                <div className="h-3 bg-gray-200 rounded"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alerts Section */}
      {alerts.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Attendance Alerts
            </h3>
            <span className="text-sm text-gray-500">
              {alerts.length} active alerts
            </span>
          </div>
          <div className="space-y-3">
            {alerts.map((alert, index) => (
              <AlertCard
                key={index}
                alert={alert}
                onDismiss={
                  isAdmin
                    ? () => {
                        setAlerts((prev) => prev.filter((_, i) => i !== index));
                      }
                    : null
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Team Overview (Admin/Manager) */}
      {dashboardData?.team && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Today's Team Overview
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-900">
                {dashboardData.team.totalTeamMembers}
              </div>
              <div className="text-sm text-blue-600">Total Members</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-900">
                {dashboardData.team.presentToday}
              </div>
              <div className="text-sm text-green-600">Present Today</div>
              <div className="text-xs text-green-500 mt-1">
                {dashboardData.team.totalTeamMembers > 0
                  ? `${(
                      (dashboardData.team.presentToday /
                        dashboardData.team.totalTeamMembers) *
                      100
                    ).toFixed(1)}%`
                  : "0%"}
              </div>
            </div>

            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-900">
                {dashboardData.team.lateToday}
              </div>
              <div className="text-sm text-yellow-600">Late Today</div>
              <div className="text-xs text-yellow-500 mt-1">
                {dashboardData.team.totalTeamMembers > 0
                  ? `${(
                      (dashboardData.team.lateToday /
                        dashboardData.team.totalTeamMembers) *
                      100
                    ).toFixed(1)}%`
                  : "0%"}
              </div>
            </div>

            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-900">
                {dashboardData.team.absentToday}
              </div>
              <div className="text-sm text-red-600">Absent Today</div>
              <div className="text-xs text-red-500 mt-1">
                {dashboardData.team.totalTeamMembers > 0
                  ? `${(
                      (dashboardData.team.absentToday /
                        dashboardData.team.totalTeamMembers) *
                      100
                    ).toFixed(1)}%`
                  : "0%"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Chart */}
      {dashboardData?.monthly && (
        <AttendanceChart
          data={dashboardData.monthly}
          title="Monthly Attendance Overview"
        />
      )}

      {/* Performance Indicators */}
      {dashboardData?.monthly && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Performance Indicators
          </h3>

          <div className="space-y-4">
            {/* Attendance Rate */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  Attendance Rate
                </span>
                <span className="text-sm text-gray-600">
                  {dashboardData.monthly.attendancePercentage.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-1000 ${
                    dashboardData.monthly.attendancePercentage >= 75
                      ? "bg-green-500"
                      : dashboardData.monthly.attendancePercentage >= 50
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                  style={{
                    width: `${Math.min(
                      dashboardData.monthly.attendancePercentage,
                      100
                    )}%`,
                  }}
                ></div>
              </div>
            </div>

            {/* Punctuality Rate */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  Punctuality Rate
                </span>
                <span className="text-sm text-gray-600">
                  {dashboardData.monthly.totalDays > 0
                    ? (
                        ((dashboardData.monthly.presentDays -
                          dashboardData.monthly.lateDays) /
                          dashboardData.monthly.totalDays) *
                        100
                      ).toFixed(1)
                    : 0}
                  %
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="h-2 bg-blue-500 rounded-full transition-all duration-1000"
                  style={{
                    width: `${
                      dashboardData.monthly.totalDays > 0
                        ? Math.min(
                            ((dashboardData.monthly.presentDays -
                              dashboardData.monthly.lateDays) /
                              dashboardData.monthly.totalDays) *
                              100,
                            100
                          )
                        : 0
                    }%`,
                  }}
                ></div>
              </div>
            </div>

            {/* Average Hours */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  Average Daily Hours
                </span>
                <span className="text-sm text-gray-600">
                  {dashboardData.monthly.averageHours.toFixed(1)}h / 8h
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="h-2 bg-indigo-500 rounded-full transition-all duration-1000"
                  style={{
                    width: `${Math.min(
                      (dashboardData.monthly.averageHours / 8) * 100,
                      100
                    )}%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceDashboard;
