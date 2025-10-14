import React, { useState, useEffect } from "react";
import { StandardButton } from "./StandardButton";
import { LoadingStates } from "./LoadingStates";
import { LeadStatusBadge } from "./LeadStatusBadge";
import { apiClient } from "../api/client";

const LeadFollowUpReminders = ({ onClose }) => {
  const [followUpLeads, setFollowUpLeads] = useState([]);
  const [overdueLeads, setOverdueLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sendingReminder, setSendingReminder] = useState(null);

  useEffect(() => {
    fetchFollowUpData();
  }, []);

  const fetchFollowUpData = async () => {
    try {
      setLoading(true);
      const [followUpResponse, overdueResponse] = await Promise.all([
        apiClient.get("/leads/followup"),
        apiClient.get("/leads/overdue"),
      ]);

      setFollowUpLeads(followUpResponse.data.data);
      setOverdueLeads(overdueResponse.data.data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch follow-up data");
    } finally {
      setLoading(false);
    }
  };

  const sendReminder = async (leadId) => {
    try {
      setSendingReminder(leadId);
      await apiClient.post(`/leads/${leadId}/remind`);

      // Show success message
      alert("Follow-up reminder sent successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to send reminder");
    } finally {
      setSendingReminder(null);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        text: `${Math.abs(diffDays)} days overdue`,
        className: "text-red-600 font-medium",
      };
    } else if (diffDays === 0) {
      return {
        text: "Due today",
        className: "text-orange-600 font-medium",
      };
    } else if (diffDays === 1) {
      return {
        text: "Due tomorrow",
        className: "text-yellow-600 font-medium",
      };
    } else {
      return {
        text: `Due in ${diffDays} days`,
        className: "text-gray-600",
      };
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
          <LoadingStates.LoadingSpinner />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-6xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-medium text-gray-900">
              Lead Follow-up Management
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Follow-up Required */}
            <div className="bg-white border border-gray-200 rounded-lg">
              <div className="p-4 border-b border-gray-200">
                <h4 className="text-lg font-medium text-gray-900">
                  Follow-up Required ({followUpLeads.length})
                </h4>
                <p className="text-sm text-gray-600">
                  Leads that need follow-up today or are overdue
                </p>
              </div>
              <div className="p-4">
                {followUpLeads.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400 mb-4"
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
                    <p>No follow-ups required</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {followUpLeads.map((lead) => {
                      const dateInfo = lead.followUpDate
                        ? formatDate(lead.followUpDate)
                        : { text: "No date set", className: "text-gray-500" };

                      return (
                        <div
                          key={lead._id}
                          className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-2">
                                <h5 className="text-sm font-medium text-gray-900 truncate">
                                  {lead.companyName}
                                </h5>
                                <LeadStatusBadge status={lead.status} />
                              </div>
                              <div className="space-y-1 text-xs text-gray-600">
                                <p>
                                  <span className="font-medium">Contact:</span>{" "}
                                  {lead.contactPerson}
                                </p>
                                <p>
                                  <span className="font-medium">Assigned:</span>{" "}
                                  {lead.assignedTo?.name || "Unassigned"}
                                </p>
                                {lead.estimatedValue && (
                                  <p>
                                    <span className="font-medium">Value:</span>{" "}
                                    {formatCurrency(lead.estimatedValue)}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="ml-4 text-right">
                              <div className={`text-xs ${dateInfo.className}`}>
                                {dateInfo.text}
                              </div>
                              <StandardButton
                                size="sm"
                                onClick={() => sendReminder(lead._id)}
                                loading={sendingReminder === lead._id}
                                className="mt-2"
                              >
                                Send Reminder
                              </StandardButton>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Overdue Leads */}
            <div className="bg-white border border-gray-200 rounded-lg">
              <div className="p-4 border-b border-gray-200">
                <h4 className="text-lg font-medium text-gray-900">
                  Overdue Leads ({overdueLeads.length})
                </h4>
                <p className="text-sm text-gray-600">
                  Leads with no activity for 7+ days
                </p>
              </div>
              <div className="p-4">
                {overdueLeads.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <svg
                      className="mx-auto h-12 w-12 text-gray-400 mb-4"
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
                    <p>No overdue leads</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {overdueLeads.map((lead) => {
                      const daysSinceUpdate = Math.floor(
                        (new Date() - new Date(lead.updatedAt)) /
                          (1000 * 60 * 60 * 24)
                      );

                      return (
                        <div
                          key={lead._id}
                          className="border border-red-200 rounded-lg p-3 bg-red-50"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-2">
                                <h5 className="text-sm font-medium text-gray-900 truncate">
                                  {lead.companyName}
                                </h5>
                                <LeadStatusBadge status={lead.status} />
                              </div>
                              <div className="space-y-1 text-xs text-gray-600">
                                <p>
                                  <span className="font-medium">Contact:</span>{" "}
                                  {lead.contactPerson}
                                </p>
                                <p>
                                  <span className="font-medium">Assigned:</span>{" "}
                                  {lead.assignedTo?.name || "Unassigned"}
                                </p>
                                {lead.estimatedValue && (
                                  <p>
                                    <span className="font-medium">Value:</span>{" "}
                                    {formatCurrency(lead.estimatedValue)}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="ml-4 text-right">
                              <div className="text-xs text-red-600 font-medium">
                                {daysSinceUpdate} days inactive
                              </div>
                              <StandardButton
                                size="sm"
                                variant="danger"
                                onClick={() => sendReminder(lead._id)}
                                loading={sendingReminder === lead._id}
                                className="mt-2"
                              >
                                Send Alert
                              </StandardButton>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end mt-6">
            <StandardButton variant="outline" onClick={onClose}>
              Close
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadFollowUpReminders;
