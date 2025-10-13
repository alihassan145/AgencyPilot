import React, { useEffect, useState } from "react";
import AttendanceSummary from "../../components/AttendanceSummary";
import AttendanceHistory from "../../components/AttendanceHistory";
import AttendanceDashboard from "../../components/AttendanceDashboard";
import AttendanceNotifications from "../../components/AttendanceNotifications";
import AttendanceSettings from "../../components/AttendanceSettings";
import api from "../../api/client";
import { usePermissions } from "../../hooks/usePermissions";
import { useAuth } from "../../context/AuthContext";

export default function AdminAttendance() {
  const { hasPerm } = usePermissions();
  const { user } = useAuth();

  // Permission checks for attendance operations
  const canViewAttendance = hasPerm("attendance-view");
  const canEditAttendance = hasPerm("attendance-edit");
  const isAdmin = user?.role === "admin";
  const isManager = user?.role === "manager";

  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [teamStats, setTeamStats] = useState(null);
  const [attendanceAlerts, setAttendanceAlerts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!canViewAttendance) return;
    fetchEmployees();
    fetchTeamStats();
    fetchAttendanceAlerts();
  }, [canViewAttendance]);

  const fetchEmployees = async () => {
    try {
      const { data } = await api.get("/users");
      setEmployees(data || []);
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  };

  const fetchTeamStats = async () => {
    try {
      const response = await api.get("/attendance/stats/team");
      setTeamStats(response.data.data);
    } catch (error) {
      console.error("Failed to fetch team stats:", error);
    }
  };

  const fetchAttendanceAlerts = async () => {
    try {
      const response = await api.get("/attendance/alerts");
      setAttendanceAlerts(response.data.data || []);
    } catch (error) {
      console.error("Failed to fetch attendance alerts:", error);
    }
  };

  const markAttendanceOverride = async (userId, date, status, notes) => {
    try {
      setLoading(true);
      await api.post("/attendance/override", {
        userId,
        date,
        status,
        notes,
      });
      // Refresh data
      fetchTeamStats();
      fetchAttendanceAlerts();
    } catch (error) {
      console.error("Failed to mark attendance override:", error);
    } finally {
      setLoading(false);
    }
  };

  // Conditional rendering AFTER all hooks
  if (!canViewAttendance) {
    return (
      <div className="max-w-7xl mx-auto p-8 lg:px-8">
        <div className="space-y-6 sm:space-y-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <h2 className="text-xl font-semibold text-red-800 mb-2">
              Access Denied
            </h2>
            <p className="text-red-600">
              You don't have permission to view attendance records.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-8 lg:px-8">
      <div className="space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Attendance Management
            </h1>
            <p className="text-gray-600">
              Monitor team attendance and working hours
            </p>
          </div>
        </div>

        {/* Attendance Dashboard with Visualizations */}
        <AttendanceDashboard isAdmin={isAdmin} isManager={isManager} />

        {/* Attendance Notifications and Alerts */}
        <AttendanceNotifications isAdmin={isAdmin} />

        {/* Attendance Settings (Admin Only) */}
        {isAdmin && <AttendanceSettings isAdmin={isAdmin} />}

        {/* Employee Selection */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Employee Attendance Details
            </h3>
            <div className="flex items-center space-x-4">
              <label className="block text-sm font-medium text-gray-700">
                Select Employee:
              </label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">Select an employee</option>
                {employees.map((employee) => (
                  <option key={employee._id} value={employee._id}>
                    {employee.name} ({employee.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedEmployee ? (
            <div className="space-y-6">
              {/* Selected Employee Summary */}
              <AttendanceSummary
                userId={selectedEmployee}
                showPayoutLink={false}
              />

              {/* Selected Employee History */}
              <AttendanceHistory userId={selectedEmployee} limit={50} />
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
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
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <p className="text-lg font-medium">
                Select an employee to view their attendance details
              </p>
              <p className="text-sm">
                Choose from the dropdown above to see detailed attendance
                information
              </p>
            </div>
          )}
        </div>

        {/* Admin Override Section */}
        {canEditAttendance && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Admin Override
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Use this section to manually mark attendance for employees when
              needed.
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex">
                <svg
                  className="w-5 h-5 text-yellow-400 mr-3 mt-0.5"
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
                    Admin Override Feature
                  </p>
                  <p className="text-yellow-700 text-sm">
                    This feature allows administrators to manually mark
                    attendance. Use with caution and ensure proper
                    documentation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
