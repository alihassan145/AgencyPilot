import React from "react";
import { usePermissions } from "../hooks/usePermissions";

const DashboardAttendanceSummary = ({ stats, loading }) => {
  const { getAccessLevel } = usePermissions();
  const attendanceScope = getAccessLevel("attendance");

  // Don't show if user doesn't have attendance permissions
  if (attendanceScope === "none") {
    return null;
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="bg-gray-200 h-6 w-48 rounded mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-gray-200 h-16 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const attendanceRate = stats.attendanceRate || 0;
  const presentToday = stats.presentToday || 0;
  const totalEmployees = stats.totalEmployees || 0;
  const employeesOnLeave = stats.employeesOnLeave || 0;
  const absentToday = Math.max(
    0,
    totalEmployees - presentToday - employeesOnLeave
  );

  // Get attendance status color
  const getAttendanceColor = (rate) => {
    if (rate >= 75) return "text-green-600 bg-green-100";
    if (rate >= 50) return "text-yellow-600 bg-yellow-100";
    return "text-red-600 bg-red-100";
  };

  const getScopeLabel = () => {
    switch (attendanceScope) {
      case "all":
        return "Organization";
      case "team":
        return "Team";
      case "self":
        return "Personal";
      default:
        return "";
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Today's Attendance Summary
        </h3>
        <span className="text-sm text-gray-500">{getScopeLabel()} View</span>
      </div>

      {/* Attendance Rate Circle */}
      <div className="flex items-center justify-center mb-6">
        <div className="relative w-32 h-32">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
            {/* Background circle */}
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke="#e5e7eb"
              strokeWidth="8"
            />
            {/* Progress circle */}
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              stroke={
                attendanceRate >= 75
                  ? "#10b981"
                  : attendanceRate >= 50
                  ? "#f59e0b"
                  : "#ef4444"
              }
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(attendanceRate / 100) * 314.16} 314.16`}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {attendanceRate}%
              </div>
              <div className="text-xs text-gray-500">Attendance</div>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Breakdown */}
      <div className="space-y-3">
        {/* Present Today */}
        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600 text-sm">✓</span>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-900">
                Present Today
              </div>
              <div className="text-xs text-gray-500">Checked in employees</div>
            </div>
          </div>
          <div className="text-lg font-bold text-green-600">{presentToday}</div>
        </div>

        {/* On Leave */}
        {employeesOnLeave > 0 && (
          <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                <span className="text-yellow-600 text-sm">🏖️</span>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">
                  On Leave
                </div>
                <div className="text-xs text-gray-500">
                  Approved leave today
                </div>
              </div>
            </div>
            <div className="text-lg font-bold text-yellow-600">
              {employeesOnLeave}
            </div>
          </div>
        )}

        {/* Absent */}
        {absentToday > 0 && (
          <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 text-sm">✗</span>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">Absent</div>
                <div className="text-xs text-gray-500">Not checked in</div>
              </div>
            </div>
            <div className="text-lg font-bold text-red-600">{absentToday}</div>
          </div>
        )}

        {/* Total Employees */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
              <span className="text-gray-600 text-sm">👥</span>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-900">
                Total {getScopeLabel()}
              </div>
              <div className="text-xs text-gray-500">
                All employees in scope
              </div>
            </div>
          </div>
          <div className="text-lg font-bold text-gray-600">
            {totalEmployees}
          </div>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div
          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getAttendanceColor(
            attendanceRate
          )}`}
        >
          <div className="w-2 h-2 rounded-full bg-current mr-2"></div>
          {attendanceRate >= 75
            ? "Excellent Attendance"
            : attendanceRate >= 50
            ? "Good Attendance"
            : "Needs Attention"}
        </div>
      </div>
    </div>
  );
};

export default DashboardAttendanceSummary;
