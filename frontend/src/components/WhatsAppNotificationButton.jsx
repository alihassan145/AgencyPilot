import React, { useState } from "react";
import { FaWhatsapp, FaSpinner, FaCheck, FaTimes } from "react-icons/fa";
import api from "../api/client";
import { usePermissions } from "../hooks/usePermissions";

export default function WhatsAppNotificationButton({
  task,
  onNotificationSent,
}) {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const { hasPerm } = usePermissions();

  // Only show for managers/admins and completed tasks
  if (!hasPerm("tasks-edit-team") && !hasPerm("tasks-edit-all")) {
    return null;
  }

  if (task.status !== "completed" && task.status !== "done") {
    return null;
  }

  const handleSendNotification = async () => {
    setSending(true);
    setResult(null);

    try {
      const response = await api.post(`/tasks/${task._id}/whatsapp`);

      setResult({
        success: true,
        message:
          response.data.message || "WhatsApp notification sent successfully!",
      });

      // Call callback if provided
      if (onNotificationSent) {
        onNotificationSent(task._id, true);
      }

      // Auto-hide success message after 3 seconds
      setTimeout(() => {
        setResult(null);
      }, 3000);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to send WhatsApp notification";

      setResult({
        success: false,
        message: errorMessage,
      });

      // Call callback if provided
      if (onNotificationSent) {
        onNotificationSent(task._id, false, errorMessage);
      }

      // Auto-hide error message after 5 seconds
      setTimeout(() => {
        setResult(null);
      }, 5000);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <button
        onClick={handleSendNotification}
        disabled={sending}
        className={`flex items-center space-x-2 px-3 py-1 rounded-md text-sm font-medium transition-colors ${
          sending
            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
            : "bg-green-100 text-green-700 hover:bg-green-200"
        }`}
        title="Send WhatsApp notification for this completed task"
      >
        {sending ? <FaSpinner className="animate-spin" /> : <FaWhatsapp />}
        <span>{sending ? "Sending..." : "WhatsApp"}</span>
      </button>

      {/* Result indicator */}
      {result && (
        <div
          className={`flex items-center space-x-1 px-2 py-1 rounded text-xs ${
            result.success
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {result.success ? <FaCheck /> : <FaTimes />}
          <span>{result.message}</span>
        </div>
      )}
    </div>
  );
}

// Bulk WhatsApp notification component for multiple completed tasks
export function BulkWhatsAppNotification({
  completedTasks,
  onBulkNotificationSent,
}) {
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState([]);
  const { hasPerm } = usePermissions();

  // Only show for managers/admins
  if (!hasPerm("tasks-edit-team") && !hasPerm("tasks-edit-all")) {
    return null;
  }

  // Only show if there are completed tasks
  if (!completedTasks || completedTasks.length === 0) {
    return null;
  }

  const handleBulkSend = async () => {
    setSending(true);
    setResults([]);

    const taskResults = [];

    for (const task of completedTasks) {
      try {
        const response = await api.post(`/tasks/${task._id}/whatsapp`);
        taskResults.push({
          taskId: task._id,
          taskTitle: task.title,
          success: true,
          message: response.data.message,
        });
      } catch (error) {
        taskResults.push({
          taskId: task._id,
          taskTitle: task.title,
          success: false,
          message:
            error.response?.data?.message || "Failed to send notification",
        });
      }
    }

    setResults(taskResults);
    setSending(false);

    // Call callback if provided
    if (onBulkNotificationSent) {
      onBulkNotificationSent(taskResults);
    }

    // Auto-hide results after 5 seconds
    setTimeout(() => {
      setResults([]);
    }, 5000);
  };

  return (
    <div className="space-y-3">
      <button
        onClick={handleBulkSend}
        disabled={sending}
        className={`flex items-center space-x-2 px-4 py-2 rounded-md font-medium transition-colors ${
          sending
            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
            : "bg-green-600 text-white hover:bg-green-700"
        }`}
      >
        {sending ? <FaSpinner className="animate-spin" /> : <FaWhatsapp />}
        <span>
          {sending
            ? `Sending to ${completedTasks.length} tasks...`
            : `Send WhatsApp to ${completedTasks.length} completed tasks`}
        </span>
      </button>

      {/* Bulk results */}
      {results.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700">
            Notification Results:
          </h4>
          <div className="max-h-40 overflow-y-auto space-y-1">
            {results.map((result, index) => (
              <div
                key={index}
                className={`flex items-center justify-between p-2 rounded text-xs ${
                  result.success
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                <div className="flex items-center space-x-2">
                  {result.success ? <FaCheck /> : <FaTimes />}
                  <span className="font-medium">{result.taskTitle}</span>
                </div>
                <span className="text-xs opacity-75">
                  {result.success ? "Sent" : "Failed"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
