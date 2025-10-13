import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";

const LeaveSummaryDashboard = () => {
  const { hasPerm } = usePermissions();
  const [summaryData, setSummaryData] = useState({
    employeesOnLeave: [],
    presentEmployees: [],
    pendingRequests: [],
    upcomingLeaves: [],
    stats: {
      totalEmployees: 0,
      onLeaveToday: 0,
      presentToday: 0,
      pendingApprovals: 0,
    },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSummaryData();
  }, []);

  const fetchSummaryData = async () => {
    try {
      setLoading(true);

      // Fetch multiple endpoints for comprehensive data
      const [statsResponse, todayResponse, pendingResponse, upcomingResponse] =
        await Promise.all([
          fetch("/api/leaves/statistics", { credentials: "include" }),
          fetch("/api/leaves/today", { credentials: "include" }),
          fetch("/api/leaves?status=pending&limit=10", {
            credentials: "include",
          }),
          fetch("/api/leaves/upcoming", { credentials: "include" }),
        ]);

      const stats = statsResponse.ok
        ? await statsResponse.json()
        : { data: {} };
      const today = todayResponse.ok
        ? await todayResponse.json()
        : { data: { onLeave: [], present: [] } };
      const pending = pendingResponse.ok
        ? await pendingResponse.json()
        : { data: [] };
      const upcoming = upcomingResponse.ok
        ? await upcomingResponse.json()
        : { data: [] };

      setSummaryData({
        employeesOnLeave: today.data?.onLeave || [],
        presentEmployees: today.data?.present || [],
        pendingRequests: pending.data || [],
        upcomingLeaves: upcoming.data || [],
        stats: {
          totalEmployees: today.data?.totalEmployees || 0,
          onLeaveToday: today.data?.onLeave?.length || 0,
          presentToday: today.data?.present?.length || 0,
          pendingApprovals: stats.data?.pendingRequests || 0,
        },
      });
    } catch (error) {
      console.error("Error fetching summary data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const getLeaveTypeColor = (leaveType) => {
    switch (leaveType) {
      case "sick":
        return "bg-red-100 text-red-800";
      case "casual":
        return "bg-blue-100 text-blue-800";
      case "annual":
        return "bg-green-100 text-green-800";
      case "maternity":
      case "paternity":
        return "bg-purple-100 text-purple-800";
      case "emergency":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (!hasPerm("leaves-view")) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500 text-center">
          You don't have permission to view leave summary.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Today's Overview
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="w-8 h-8 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-blue-600">
                  Total Employees
                </p>
                <p className="text-2xl font-semibold text-blue-900">
                  {summaryData.stats.totalEmployees}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="w-8 h-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-green-600">
                  Present Today
                </p>
                <p className="text-2xl font-semibold text-green-900">
                  {summaryData.stats.presentToday}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="w-8 h-8 text-orange-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 7V3a4 4 0 118 0v4m-4 8a2 2 0 100-4 2 2 0 000 4zm0 0v4a2 2 0 002 2h6a2 2 0 002-2v-4a2 2 0 00-2-2H10a2 2 0 00-2 2z"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-orange-600">
                  On Leave Today
                </p>
                <p className="text-2xl font-semibold text-orange-900">
                  {summaryData.stats.onLeaveToday}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg
                  className="w-8 h-8 text-yellow-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-yellow-600">
                  Pending Approvals
                </p>
                <p className="text-2xl font-semibold text-yellow-900">
                  {summaryData.stats.pendingApprovals}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Employees on Leave Today */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Employees on Leave Today ({summaryData.employeesOnLeave.length})
          </h3>

          {summaryData.employeesOnLeave.length === 0 ? (
            <p className="text-gray-500 text-center py-4">
              No employees on leave today
            </p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {summaryData.employeesOnLeave.map((employee, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                      <span className="text-orange-600 font-medium text-sm">
                        {employee.name?.charAt(0) || "U"}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {employee.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {employee.department}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${getLeaveTypeColor(
                        employee.leaveType
                      )}`}
                    >
                      {employee.leaveType}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      Until {formatDate(employee.endDate)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Requests */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Pending Requests ({summaryData.pendingRequests.length})
          </h3>

          {summaryData.pendingRequests.length === 0 ? (
            <p className="text-gray-500 text-center py-4">
              No pending requests
            </p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {summaryData.pendingRequests.map((request) => (
                <div
                  key={request._id}
                  className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                      <span className="text-yellow-600 font-medium text-sm">
                        {request.employeeId?.name?.charAt(0) || "U"}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {request.employeeId?.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(request.startDate)} -{" "}
                        {formatDate(request.endDate)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${getLeaveTypeColor(
                        request.leaveType
                      )}`}
                    >
                      {request.leaveType}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {request.totalDays} day
                      {request.totalDays !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Leaves */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Upcoming Leaves (Next 7 Days)
        </h3>

        {summaryData.upcomingLeaves.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No upcoming leaves</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Leave Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Start Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {summaryData.upcomingLeaves.map((leave) => (
                  <tr key={leave._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-medium text-sm">
                            {leave.employeeId?.name?.charAt(0) || "U"}
                          </span>
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">
                            {leave.employeeId?.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {leave.employeeId?.department}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getLeaveTypeColor(
                          leave.leaveType
                        )}`}
                      >
                        {leave.leaveType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(leave.startDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {leave.totalDays} day{leave.totalDays !== 1 ? "s" : ""}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full border ${
                          leave.status === "approved"
                            ? "bg-green-100 text-green-800 border-green-200"
                            : "bg-yellow-100 text-yellow-800 border-yellow-200"
                        }`}
                      >
                        {leave.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaveSummaryDashboard;
