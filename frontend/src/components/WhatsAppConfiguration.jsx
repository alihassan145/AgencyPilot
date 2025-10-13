import React, { useState, useEffect } from "react";
import {
  FaWhatsapp,
  FaCheck,
  FaTimes,
  FaTest,
  FaHistory,
  FaCog,
} from "react-icons/fa";
import api from "../api/client";

export default function WhatsAppConfiguration() {
  const [configurations, setConfigurations] = useState([]);
  const [activeConfig, setActiveConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [formData, setFormData] = useState({
    groupName: "",
    groupUrl: "",
    description: "",
    notificationTypes: ["task_completion"],
    settings: {
      enableTaskCompletion: true,
      enableLeaveRequests: false,
      enableAttendanceAlerts: false,
      enableReportSubmissions: false,
      enableClientUpdates: false,
      enableSystemAlerts: false,
      messageFormat: "detailed",
      includeEmojis: true,
      includeTimestamp: true,
    },
  });

  useEffect(() => {
    fetchConfigurations();
    fetchActiveConfiguration();
  }, []);

  const fetchConfigurations = async () => {
    try {
      const response = await api.get("/whatsapp/configurations");
      setConfigurations(response.data);
    } catch (error) {
      console.error("Error fetching WhatsApp configurations:", error);
    }
  };

  const fetchActiveConfiguration = async () => {
    try {
      const response = await api.get("/whatsapp/configuration/active");
      setActiveConfig(response.data);
    } catch (error) {
      console.error("Error fetching active WhatsApp configuration:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateConfiguration = async (e) => {
    e.preventDefault();
    try {
      await api.post("/whatsapp/configuration", formData);
      setShowCreateModal(false);
      setFormData({
        groupName: "",
        groupUrl: "",
        description: "",
        notificationTypes: ["task_completion"],
        settings: {
          enableTaskCompletion: true,
          enableLeaveRequests: false,
          enableAttendanceAlerts: false,
          enableReportSubmissions: false,
          enableClientUpdates: false,
          enableSystemAlerts: false,
          messageFormat: "detailed",
          includeEmojis: true,
          includeTimestamp: true,
        },
      });
      fetchConfigurations();
      fetchActiveConfiguration();
    } catch (error) {
      console.error("Error creating WhatsApp configuration:", error);
      alert(
        "Error creating configuration: " +
          (error.response?.data?.message || error.message)
      );
    }
  };

  const handleTestConfiguration = async (groupUrl) => {
    try {
      setTestResult({ loading: true });
      const response = await api.post("/whatsapp/test", { groupUrl });
      setTestResult({ success: true, message: response.data.message });
    } catch (error) {
      setTestResult({
        success: false,
        message: error.response?.data?.message || error.message,
      });
    }
  };

  const handleDeleteConfiguration = async (configId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this WhatsApp configuration?"
      )
    ) {
      return;
    }

    try {
      await api.delete(`/whatsapp/configuration/${configId}`);
      fetchConfigurations();
      fetchActiveConfiguration();
    } catch (error) {
      console.error("Error deleting WhatsApp configuration:", error);
      alert(
        "Error deleting configuration: " +
          (error.response?.data?.message || error.message)
      );
    }
  };

  const fetchNotificationHistory = async () => {
    try {
      const response = await api.get("/whatsapp/history");
      setHistory(response.data);
      setShowHistoryModal(true);
    } catch (error) {
      console.error("Error fetching WhatsApp history:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-gray-500">Loading WhatsApp configurations...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <FaWhatsapp className="text-2xl text-green-600" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              WhatsApp Integration
            </h2>
            <p className="text-sm text-gray-600">
              Configure WhatsApp notifications for task completions
            </p>
          </div>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={fetchNotificationHistory}
            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 flex items-center space-x-2"
          >
            <FaHistory />
            <span>History</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center space-x-2"
          >
            <FaCog />
            <span>New Configuration</span>
          </button>
        </div>
      </div>

      {/* Active Configuration */}
      {activeConfig && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-green-900">
                Active Configuration
              </h3>
              <p className="text-sm text-green-700">{activeConfig.groupName}</p>
              <p className="text-xs text-green-600 mt-1">
                Success Rate: {activeConfig.successRate || 0}% • Total Messages:{" "}
                {activeConfig.stats?.totalMessagesSent || 0}
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleTestConfiguration(activeConfig.groupUrl)}
                className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 flex items-center space-x-1"
              >
                <FaTest />
                <span>Test</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Configuration List */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            All Configurations
          </h3>
        </div>
        <div className="divide-y divide-gray-200">
          {configurations.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No WhatsApp configurations found. Create one to get started.
            </div>
          ) : (
            configurations.map((config) => (
              <div
                key={config._id}
                className="p-6 flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <h4 className="font-medium text-gray-900">
                      {config.groupName}
                    </h4>
                    {config.isActive && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {config.description}
                  </p>
                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                    <span>
                      Created: {new Date(config.createdAt).toLocaleDateString()}
                    </span>
                    <span>
                      Messages: {config.stats?.totalMessagesSent || 0}
                    </span>
                    <span>Success Rate: {config.successRate || 0}%</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleTestConfiguration(config.groupUrl)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    title="Test Configuration"
                  >
                    <FaTest />
                  </button>
                  <button
                    onClick={() => handleDeleteConfiguration(config._id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                    title="Delete Configuration"
                  >
                    <FaTimes />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Configuration Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">
              Create WhatsApp Configuration
            </h3>
            <form onSubmit={handleCreateConfiguration} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  value={formData.groupName}
                  onChange={(e) =>
                    setFormData({ ...formData, groupName: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-md"
                  required
                  placeholder="e.g., Agency Pro Team"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  WhatsApp Group URL *
                </label>
                <input
                  type="url"
                  value={formData.groupUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, groupUrl: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-md"
                  required
                  placeholder="https://api.whatsapp.com/..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Must be a valid HTTPS URL containing 'whatsapp', 'webhook', or
                  'api'
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full p-2 border border-gray-300 rounded-md h-20"
                  placeholder="Optional description for this configuration"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notification Settings
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.settings.enableTaskCompletion}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          settings: {
                            ...formData.settings,
                            enableTaskCompletion: e.target.checked,
                          },
                        })
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">
                      Task Completion Notifications
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.settings.includeEmojis}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          settings: {
                            ...formData.settings,
                            includeEmojis: e.target.checked,
                          },
                        })
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">Include Emojis</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Create Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Test Result Modal */}
      {showTestModal && testResult && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Test Result</h3>
            {testResult.loading ? (
              <div className="text-center py-4">
                <div className="text-gray-500">Sending test message...</div>
              </div>
            ) : (
              <div
                className={`p-4 rounded-md ${
                  testResult.success
                    ? "bg-green-50 text-green-800"
                    : "bg-red-50 text-red-800"
                }`}
              >
                <div className="flex items-center space-x-2">
                  {testResult.success ? <FaCheck /> : <FaTimes />}
                  <span className="font-medium">
                    {testResult.success ? "Success" : "Failed"}
                  </span>
                </div>
                <p className="mt-2 text-sm">{testResult.message}</p>
              </div>
            )}
            <div className="flex justify-end mt-4">
              <button
                onClick={() => {
                  setShowTestModal(false);
                  setTestResult(null);
                }}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">
                WhatsApp Notification History
              </h3>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <FaTimes />
              </button>
            </div>
            <div className="space-y-3">
              {history.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No notification history found.
                </div>
              ) : (
                history.map((entry, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            entry.details?.success
                              ? "bg-green-500"
                              : "bg-red-500"
                          }`}
                        ></div>
                        <span className="font-medium">
                          {entry.details?.type || "Unknown"}
                        </span>
                        <span className="text-sm text-gray-500">
                          {new Date(entry.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          entry.details?.success
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {entry.details?.success ? "Success" : "Failed"}
                      </span>
                    </div>
                    {entry.details?.error && (
                      <p className="text-sm text-red-600 mt-2">
                        Error: {entry.details.error}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
