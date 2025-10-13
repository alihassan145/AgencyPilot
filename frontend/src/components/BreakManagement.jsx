import React, { useState, useEffect } from "react";
import api from "../api/client";

const BreakManagement = () => {
  const [breaks, setBreaks] = useState([]);
  const [currentBreak, setCurrentBreak] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchTodayBreaks();
  }, []);

  const fetchTodayBreaks = async () => {
    try {
      // For now, we'll use mock data
      // In a real implementation, you'd fetch from the attendance API
      setBreaks([]);
    } catch (error) {
      console.error("Failed to fetch breaks:", error);
    }
  };

  const startBreak = async (type = "other") => {
    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/attendance/break", {
        type,
        startTime: new Date().toISOString(),
      });

      if (response.data.success) {
        setCurrentBreak({
          type,
          startTime: new Date(),
          id: Date.now(), // temporary ID
        });
        setMessage(
          `${type.charAt(0).toUpperCase() + type.slice(1)} break started`
        );
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || "Failed to start break";
      setMessage(errorMsg);
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  const endBreak = async () => {
    if (!currentBreak) return;

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post("/attendance/break", {
        type: currentBreak.type,
        startTime: currentBreak.startTime.toISOString(),
        endTime: new Date().toISOString(),
      });

      if (response.data.success) {
        const duration = Math.round(
          (new Date() - currentBreak.startTime) / (1000 * 60)
        );
        setBreaks((prev) => [
          ...prev,
          {
            ...currentBreak,
            endTime: new Date(),
            duration,
          },
        ]);
        setCurrentBreak(null);
        setMessage(`Break ended (${duration} minutes)`);
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || "Failed to end break";
      setMessage(errorMsg);
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDuration = (minutes) => {
    if (!minutes) return "0m";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getBreakTypeIcon = (type) => {
    switch (type) {
      case "lunch":
        return "🍽️";
      case "tea":
        return "☕";
      default:
        return "⏸️";
    }
  };

  const getBreakTypeColor = (type) => {
    switch (type) {
      case "lunch":
        return "bg-orange-100 text-orange-800";
      case "tea":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const totalBreakTime = breaks.reduce(
    (total, breakItem) => total + (breakItem.duration || 0),
    0
  );
  const currentBreakDuration = currentBreak
    ? Math.round((new Date() - currentBreak.startTime) / (1000 * 60))
    : 0;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-medium text-gray-900">
            Break Management
          </h3>
          <p className="text-sm text-gray-600">
            Track your break times throughout the day
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Total Break Time</div>
          <div className="text-lg font-semibold text-gray-900">
            {formatDuration(totalBreakTime + currentBreakDuration)}
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`mb-4 p-3 rounded-md ${
            message.includes("started") || message.includes("ended")
              ? "bg-green-50 border border-green-200 text-green-700"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          <div className="flex items-center">
            <svg
              className="w-4 h-4 mr-2"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            {message}
          </div>
        </div>
      )}

      {/* Current Break Status */}
      {currentBreak && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <span className="text-2xl mr-3">
                {getBreakTypeIcon(currentBreak.type)}
              </span>
              <div>
                <div className="font-medium text-blue-900">
                  {currentBreak.type.charAt(0).toUpperCase() +
                    currentBreak.type.slice(1)}{" "}
                  Break in Progress
                </div>
                <div className="text-sm text-blue-700">
                  Started at {formatTime(currentBreak.startTime)} • Duration:{" "}
                  {formatDuration(currentBreakDuration)}
                </div>
              </div>
            </div>
            <button
              onClick={endBreak}
              disabled={loading}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
            >
              {loading ? "Ending..." : "End Break"}
            </button>
          </div>
        </div>
      )}

      {/* Break Controls */}
      {!currentBreak && (
        <div className="mb-6">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => startBreak("lunch")}
              disabled={loading}
              className="flex items-center px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50"
            >
              <span className="mr-2">🍽️</span>
              {loading ? "Starting..." : "Lunch Break"}
            </button>

            <button
              onClick={() => startBreak("tea")}
              disabled={loading}
              className="flex items-center px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50"
            >
              <span className="mr-2">☕</span>
              {loading ? "Starting..." : "Tea Break"}
            </button>

            <button
              onClick={() => startBreak("other")}
              disabled={loading}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
            >
              <span className="mr-2">⏸️</span>
              {loading ? "Starting..." : "Other Break"}
            </button>
          </div>
        </div>
      )}

      {/* Break History */}
      <div>
        <h4 className="text-md font-medium text-gray-900 mb-3">
          Today's Breaks
        </h4>

        {breaks.length === 0 && !currentBreak && (
          <div className="text-center py-8 text-gray-500">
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
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-lg font-medium">No breaks taken today</p>
            <p className="text-sm">Start a break using the buttons above</p>
          </div>
        )}

        {breaks.length > 0 && (
          <div className="space-y-3">
            {breaks.map((breakItem, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center">
                  <span className="text-xl mr-3">
                    {getBreakTypeIcon(breakItem.type)}
                  </span>
                  <div>
                    <div className="font-medium text-gray-900">
                      {breakItem.type.charAt(0).toUpperCase() +
                        breakItem.type.slice(1)}{" "}
                      Break
                    </div>
                    <div className="text-sm text-gray-600">
                      {formatTime(breakItem.startTime)} -{" "}
                      {formatTime(breakItem.endTime)}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getBreakTypeColor(
                      breakItem.type
                    )}`}
                  >
                    {formatDuration(breakItem.duration)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Break Guidelines */}
      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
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
            <p className="text-yellow-800 font-medium text-sm">
              Break Guidelines
            </p>
            <ul className="text-yellow-700 text-xs mt-1 space-y-1">
              <li>• Lunch breaks are typically 30-60 minutes</li>
              <li>• Tea breaks should be kept to 10-15 minutes</li>
              <li>• Remember to end your break when you return to work</li>
              <li>• Break time is deducted from total working hours</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakManagement;
