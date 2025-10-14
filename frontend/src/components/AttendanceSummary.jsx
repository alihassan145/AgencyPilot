import React, { useState, useEffect } from "react";
import api from "../api/client";

const AttendanceSummary = ({ userId, showPayoutLink = true, onNavigate }) => {
  const [summary, setSummary] = useState(null);
  const [monthlyStats, setMonthlyStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAttendanceSummary();
  }, [userId]);

  const fetchAttendanceSummary = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch current status
      const statusResponse = await api.get("/attendance/status");

      // Fetch monthly stats
      const now = new Date();
      const monthlyResponse = await api.get("/attendance/stats/monthly", {
        params: {
          year: now.getFullYear(),
          month: now.getMonth() + 1,
          employee: userId,
        },
      });

      setSummary(statusResponse.data.data);
      setMonthlyStats(monthlyResponse.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch attendance summary"
      );
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceColor = (percentage) => {
    if (percentage >= 75) return "text-green-600 bg-green-50 border-green-200";
    if (percentage >= 50)
      return "text-yellow-600 bg-yellow-50 border-yellow-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      present: { color: "bg-green-100 text-green-800", label: "Present" },
      late: { color: "bg-yellow-100 text-yellow-800", label: "Late" },
      absent: { color: "bg-red-100 text-red-800", label: "Absent" },
      half_day: { color: "bg-blue-100 text-blue-800", label: "Half Day" },
      on_leave: { color: "bg-purple-100 text-purple-800", label: "On Leave" },
    };

    const config = statusConfig[status] || statusConfig.absent;
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}
      >
        {config.label}
      </span>
    );
  };

  const formatTime = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatHours = (hours) => {
    if (typeof hours !== "number") return "0.00";
    return hours.toFixed(2);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            <div className="h-3 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-red-800 mb-2">
          Error Loading Attendance
        </h3>
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchAttendanceSummary}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Today's Status */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            Today's Attendance
          </h3>
          {summary && getStatusBadge(summary.status)}
        </div>

        {summary ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {formatTime(summary.checkIn)}
              </div>
              <div className="text-sm text-gray-500">Check In</div>
            </div>

            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {formatTime(summary.checkOut)}
              </div>
              <div className="text-sm text-gray-500">Check Out</div>
            </div>

            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {formatHours(summary.totalHours)}
              </div>
              <div className="text-sm text-gray-500">Hours Worked</div>
            </div>

            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">
                {summary.lateMinutes || 0}
              </div>
              <div className="text-sm text-gray-500">Late Minutes</div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No attendance record for today
          </div>
        )}
      </div>

      {/* Monthly Summary */}
      {monthlyStats && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Monthly Summary
            </h3>
            <div
              className={`px-3 py-1 rounded-full border text-sm font-medium ${getAttendanceColor(
                monthlyStats.attendancePercentage
              )}`}
            >
              {monthlyStats.attendancePercentage.toFixed(1)}% Attendance
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-900">
                {monthlyStats.totalDays}
              </div>
              <div className="text-sm text-blue-600">Total Days</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-900">
                {monthlyStats.presentDays}
              </div>
              <div className="text-sm text-green-600">Present Days</div>
            </div>

            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-900">
                {monthlyStats.lateDays}
              </div>
              <div className="text-sm text-yellow-600">Late Days</div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-900">
                {monthlyStats.halfDays}
              </div>
              <div className="text-sm text-purple-600">Half Days</div>
            </div>

            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-900">
                {monthlyStats.absentDays}
              </div>
              <div className="text-sm text-red-600">Absent Days</div>
            </div>

            <div className="text-center p-4 bg-indigo-50 rounded-lg">
              <div className="text-2xl font-bold text-indigo-900">
                {formatHours(monthlyStats.totalHours)}
              </div>
              <div className="text-sm text-indigo-600">Total Hours</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-xl font-bold text-gray-900">
                {formatHours(monthlyStats.averageHours)}
              </div>
              <div className="text-sm text-gray-500">Average Hours/Day</div>
            </div>

            {showPayoutLink && (
              <div className="flex items-center justify-center p-4">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof onNavigate === "function") {
                      onNavigate("payroll");
                    } else {
                      // Fallback to app-level navigation event for Dashboard
                      window.dispatchEvent(
                        new CustomEvent("dashboard:navigate", {
                          detail: { tab: "payroll" },
                        })
                      );
                    }
                  }}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  View Payout Summary
                  <svg
                    className="ml-2 -mr-1 w-4 h-4"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Attendance Pattern Analysis */}
      {monthlyStats && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Attendance Analysis
          </h3>

          <div className="space-y-4">
            {monthlyStats.attendancePercentage >= 75 && (
              <div className="flex items-center p-4 bg-green-50 border border-green-200 rounded-lg">
                <svg
                  className="w-5 h-5 text-green-500 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-green-800 font-medium">
                    Excellent Attendance!
                  </p>
                  <p className="text-green-600 text-sm">
                    Your attendance is above 75%. Keep up the great work!
                  </p>
                </div>
              </div>
            )}

            {monthlyStats.attendancePercentage >= 50 &&
              monthlyStats.attendancePercentage < 75 && (
                <div className="flex items-center p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <svg
                    className="w-5 h-5 text-yellow-500 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div>
                    <p className="text-yellow-800 font-medium">
                      Attendance Needs Improvement
                    </p>
                    <p className="text-yellow-600 text-sm">
                      Your attendance is between 50-75%. Try to improve
                      consistency.
                    </p>
                  </div>
                </div>
              )}

            {monthlyStats.attendancePercentage < 50 && (
              <div className="flex items-center p-4 bg-red-50 border border-red-200 rounded-lg">
                <svg
                  className="w-5 h-5 text-red-500 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-red-800 font-medium">
                    Critical: Low Attendance
                  </p>
                  <p className="text-red-600 text-sm">
                    Your attendance is below 50%. This may affect your job
                    status. Please contact HR.
                  </p>
                </div>
              </div>
            )}

            {monthlyStats.lateDays > 5 && (
              <div className="flex items-center p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <svg
                  className="w-5 h-5 text-orange-500 mr-3"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-orange-800 font-medium">
                    Frequent Late Arrivals
                  </p>
                  <p className="text-orange-600 text-sm">
                    You've been late {monthlyStats.lateDays} times this month.
                    Try to arrive on time.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceSummary;
