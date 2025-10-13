import React, { useState, useEffect } from "react";
import api from "../api/client";

const AttendanceSettings = ({ userId, isAdmin = false }) => {
  const [settings, setSettings] = useState({
    autoCheckIn: true,
    autoCheckOut: true,
    graceMinutes: 15,
    officialStart: "10:00",
    officialEnd: "19:00",
    expectedHours: 8,
    halfDayThreshold: 4,
    latePenaltyPerMinute: 0,
    overtimeBonusPerHour: 0,
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchSettings();
  }, [userId]);

  const fetchSettings = async () => {
    try {
      // For now, we'll use default settings
      // In a real implementation, you'd fetch from an API
      setSettings((prev) => prev);
    } catch (error) {
      console.error("Failed to fetch attendance settings:", error);
    }
  };

  const handleSettingChange = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const saveSettings = async () => {
    try {
      setLoading(true);
      setMessage("");

      // For now, just simulate saving
      // In a real implementation, you'd save to an API
      await new Promise((resolve) => setTimeout(resolve, 1000));

      setMessage("Settings saved successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      setMessage("Failed to save settings");
      setTimeout(() => setMessage(""), 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-medium text-gray-900">
          Attendance Settings
        </h3>
        <button
          onClick={saveSettings}
          disabled={loading}
          className={`px-4 py-2 rounded-md text-white font-medium ${
            loading
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          }`}
        >
          {loading ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {message && (
        <div
          className={`mb-4 p-4 rounded-md ${
            message.includes("successfully")
              ? "bg-green-50 border border-green-200 text-green-700"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      <div className="space-y-6">
        {/* Auto Attendance Settings */}
        <div>
          <h4 className="text-md font-medium text-gray-900 mb-3">
            Automatic Attendance
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Auto Check-In
                </label>
                <p className="text-xs text-gray-500">
                  Automatically check in when you first access the system
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoCheckIn}
                onChange={(e) =>
                  handleSettingChange("autoCheckIn", e.target.checked)
                }
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Auto Check-Out
                </label>
                <p className="text-xs text-gray-500">
                  Automatically check out after inactivity (future feature)
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoCheckOut}
                onChange={(e) =>
                  handleSettingChange("autoCheckOut", e.target.checked)
                }
                disabled
                className="h-4 w-4 text-gray-400 border-gray-300 rounded cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* Office Hours Settings (Admin Only) */}
        {isAdmin && (
          <div>
            <h4 className="text-md font-medium text-gray-900 mb-3">
              Office Hours Configuration
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Official Start Time
                </label>
                <input
                  type="time"
                  value={settings.officialStart}
                  onChange={(e) =>
                    handleSettingChange("officialStart", e.target.value)
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Official End Time
                </label>
                <input
                  type="time"
                  value={settings.officialEnd}
                  onChange={(e) =>
                    handleSettingChange("officialEnd", e.target.value)
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grace Period (minutes)
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={settings.graceMinutes}
                  onChange={(e) =>
                    handleSettingChange(
                      "graceMinutes",
                      parseInt(e.target.value)
                    )
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Time allowed after official start without being marked late
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expected Hours per Day
                </label>
                <input
                  type="number"
                  min="1"
                  max="24"
                  step="0.5"
                  value={settings.expectedHours}
                  onChange={(e) =>
                    handleSettingChange(
                      "expectedHours",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Penalty and Bonus Settings (Admin Only) */}
        {isAdmin && (
          <div>
            <h4 className="text-md font-medium text-gray-900 mb-3">
              Penalty & Bonus Configuration
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Late Penalty (per minute)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.latePenaltyPerMinute}
                  onChange={(e) =>
                    handleSettingChange(
                      "latePenaltyPerMinute",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Amount deducted per minute of lateness
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Overtime Bonus (per hour)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={settings.overtimeBonusPerHour}
                  onChange={(e) =>
                    handleSettingChange(
                      "overtimeBonusPerHour",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Bonus amount per hour of overtime work
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Half Day Threshold (hours)
                </label>
                <input
                  type="number"
                  min="1"
                  max="12"
                  step="0.5"
                  value={settings.halfDayThreshold}
                  onChange={(e) =>
                    handleSettingChange(
                      "halfDayThreshold",
                      parseFloat(e.target.value)
                    )
                  }
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum hours required to avoid half-day marking
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Future Features */}
        <div>
          <h4 className="text-md font-medium text-gray-900 mb-3">
            Future Features
          </h4>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-gray-600">
                <svg
                  className="w-4 h-4 mr-2 text-gray-400"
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
                Auto-logout after 5-10 minutes of inactivity
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <svg
                  className="w-4 h-4 mr-2 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                </svg>
                GPS location tracking for check-in/check-out
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <svg
                  className="w-4 h-4 mr-2 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 17h5l-5 5v-5zM4 19l5-5 5 5H4z"
                  />
                </svg>
                Biometric authentication integration
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceSettings;
