import React, { useState, useEffect } from "react";
import api from "../api/client";

const AttendanceButtons = ({ className = "" }) => {
  const [currentStatus, setCurrentStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchCurrentStatus();
    // Set up interval to refresh status every 30 seconds
    const interval = setInterval(fetchCurrentStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchCurrentStatus = async () => {
    try {
      const response = await api.get("/attendance/status");
      setCurrentStatus(response.data.data);
    } catch (error) {
      console.error("Failed to fetch attendance status:", error);
    }
  };

  const isCheckedIn = currentStatus?.checkIn && !currentStatus?.checkOut;

  const handleCheckIn = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/attendance/check-in", {
        timestamp: new Date().toISOString(),
        location: "Web App",
      });

      if (response.data.success) {
        setMessage("Checked in successfully!");
        fetchCurrentStatus();

        // Clear message after 3 seconds
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || "Failed to check in";
      setMessage(errorMsg);
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/attendance/check-out", {
        timestamp: new Date().toISOString(),
        location: "Web App",
      });

      if (response.data.success) {
        setMessage("Checked out successfully!");
        fetchCurrentStatus();

        // Clear message after 3 seconds
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || "Failed to check out";
      setMessage(errorMsg);
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date) => {
    if (!date) return null;
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Status Indicator */}
      {currentStatus && (
        <div className="hidden md:flex items-center text-xs text-gray-600 mr-2">
          {isCheckedIn ? (
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
              <span>In: {formatTime(currentStatus.checkIn)}</span>
            </div>
          ) : currentStatus.checkOut ? (
            <div className="flex items-center">
              <div className="w-2 h-2 bg-gray-500 rounded-full mr-1"></div>
              <span>Out: {formatTime(currentStatus.checkOut)}</span>
            </div>
          ) : (
            <div className="flex items-center">
              <div className="w-2 h-2 bg-red-500 rounded-full mr-1"></div>
              <span>Not checked in</span>
            </div>
          )}
        </div>
      )}

      {/* Check In Button */}
      <button
        onClick={handleCheckIn}
        disabled={isCheckedIn || loading}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          isCheckedIn || loading
            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
        }`}
        title={isCheckedIn ? "Already checked in" : "Check in for today"}
      >
        {loading ? (
          <div className="flex items-center">
            <svg
              className="animate-spin -ml-1 mr-1 h-3 w-3 text-current"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span className="hidden sm:inline">Processing...</span>
          </div>
        ) : (
          <>
            <svg
              className="w-4 h-4 inline mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
              />
            </svg>
            <span className="hidden sm:inline">Check In</span>
          </>
        )}
      </button>

      {/* Check Out Button */}
      <button
        onClick={handleCheckOut}
        disabled={!isCheckedIn || loading}
        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
          !isCheckedIn || loading
            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
            : "bg-red-600 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        }`}
        title={!isCheckedIn ? "Check in first" : "Check out for today"}
      >
        {loading ? (
          <div className="flex items-center">
            <svg
              className="animate-spin -ml-1 mr-1 h-3 w-3 text-current"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span className="hidden sm:inline">Processing...</span>
          </div>
        ) : (
          <>
            <svg
              className="w-4 h-4 inline mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            <span className="hidden sm:inline">Check Out</span>
          </>
        )}
      </button>

      {/* Message Toast */}
      {message && (
        <div className="fixed top-4 right-4 z-50 max-w-sm">
          <div
            className={`p-4 rounded-md shadow-lg ${
              message.includes("successfully")
                ? "bg-green-50 border border-green-200 text-green-800"
                : "bg-red-50 border border-red-200 text-red-800"
            }`}
          >
            <div className="flex">
              <div className="flex-shrink-0">
                {message.includes("successfully") ? (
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
                <p className="text-sm font-medium">{message}</p>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setMessage("")}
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
        </div>
      )}
    </div>
  );
};

export default AttendanceButtons;
