import React, { useState, useEffect } from "react";
import AttendanceSummary from "../../components/AttendanceSummary";
import AttendanceHistory from "../../components/AttendanceHistory";
import BreakManagement from "../../components/BreakManagement";
import AttendanceSettings from "../../components/AttendanceSettings";
import api from "../../api/client";

export default function EmployeeAttendance() {
  const [currentStatus, setCurrentStatus] = useState(null);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCurrentStatus();
  }, []);

  const fetchCurrentStatus = async () => {
    try {
      const response = await api.get("/attendance/status");
      setCurrentStatus(response.data.data);
    } catch (error) {
      console.error("Failed to fetch current status:", error);
    }
  };

  const isCheckedIn = currentStatus?.checkIn && !currentStatus?.checkOut;

  const checkIn = async () => {
    try {
      setLoading(true);
      const response = await api.post("/attendance/check-in");
      if (response.data.success) {
        setMsg("Checked in successfully");
        fetchCurrentStatus();
      }
    } catch (error) {
      setMsg(error.response?.data?.message || "Failed to check in");
    } finally {
      setLoading(false);
    }
  };

  const checkOut = async () => {
    try {
      setLoading(true);
      const response = await api.post("/attendance/check-out");
      if (response.data.success) {
        setMsg("Checked out successfully");
        fetchCurrentStatus();
      }
    } catch (error) {
      setMsg(error.response?.data?.message || "Failed to check out");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8 lg:px-8">
      <div className="space-y-6 sm:space-y-8">
        {/* Header with Check-in/Check-out buttons */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Attendance</h1>
            <p className="text-gray-600">
              Track your daily attendance and working hours
            </p>
          </div>
          <div className="space-x-3">
            <button
              onClick={checkIn}
              disabled={isCheckedIn || loading}
              className={`px-4 py-2 rounded-md text-white font-medium ${
                isCheckedIn || loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              }`}
            >
              {loading ? "Processing..." : "Check In"}
            </button>
            <button
              onClick={checkOut}
              disabled={!isCheckedIn || loading}
              className={`px-4 py-2 rounded-md text-white font-medium ${
                !isCheckedIn || loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              }`}
            >
              {loading ? "Processing..." : "Check Out"}
            </button>
          </div>
        </div>

        {/* Success/Error Messages */}
        {msg && (
          <div
            className={`p-4 rounded-md ${
              msg.includes("successfully")
                ? "bg-green-50 border border-green-200 text-green-700"
                : "bg-red-50 border border-red-200 text-red-700"
            }`}
          >
            <div className="flex">
              <div className="flex-shrink-0">
                {msg.includes("successfully") ? (
                  <svg
                    className="h-5 w-5 text-green-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-5 w-5 text-red-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium">{msg}</p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setMsg("")}
                  className="inline-flex text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Dismiss</span>
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Attendance Summary */}
        <AttendanceSummary showPayoutLink={true} />

        {/* Break Management */}
        <BreakManagement />

        {/* Attendance Settings */}
        <AttendanceSettings />

        {/* Attendance History */}
        <AttendanceHistory limit={30} />
      </div>
    </div>
  );
}
