import React from "react";
import { LeadStatusBadge } from "./LeadStatusBadge";

const LeadsFollowUpList = ({ leads, type = "followup" }) => {
  if (!leads || leads.length === 0) {
    const message =
      type === "followup" ? "No leads require follow-up" : "No overdue leads";

    return (
      <div className="flex items-center justify-center h-32 text-gray-500">
        <div className="text-center">
          <svg
            className="mx-auto h-8 w-8 text-gray-400 mb-2"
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
          <p className="text-sm">{message}</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        text: `${Math.abs(diffDays)} days ago`,
        className: "text-red-600 font-medium",
      };
    } else if (diffDays === 0) {
      return {
        text: "Today",
        className: "text-orange-600 font-medium",
      };
    } else if (diffDays === 1) {
      return {
        text: "Tomorrow",
        className: "text-yellow-600 font-medium",
      };
    } else {
      return {
        text: `In ${diffDays} days`,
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

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high":
        return "text-red-600 bg-red-100";
      case "medium":
        return "text-yellow-600 bg-yellow-100";
      case "low":
        return "text-green-600 bg-green-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <div className="space-y-3 max-h-96 overflow-y-auto">
      {leads.map((lead) => {
        const dateInfo =
          type === "followup" && lead.followUpDate
            ? formatDate(lead.followUpDate)
            : { text: "No date set", className: "text-gray-500" };

        return (
          <div
            key={lead._id}
            className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-2">
                  <h4 className="text-sm font-medium text-gray-900 truncate">
                    {lead.companyName}
                  </h4>
                  <LeadStatusBadge status={lead.status} />
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(
                      lead.priority
                    )}`}
                  >
                    {lead.priority?.toUpperCase()}
                  </span>
                </div>

                <div className="space-y-1 text-sm text-gray-600">
                  <p>
                    <span className="font-medium">Contact:</span>{" "}
                    {lead.contactPerson}
                  </p>
                  <p>
                    <span className="font-medium">Assigned to:</span>{" "}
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
                {type === "followup" ? (
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Follow-up</div>
                    <div className={`text-sm ${dateInfo.className}`}>
                      {dateInfo.text}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-xs text-gray-500 mb-1">
                      Last updated
                    </div>
                    <div className="text-sm text-red-600 font-medium">
                      {formatDate(lead.updatedAt).text}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-3 flex space-x-2">
              <button className="inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                <svg
                  className="w-3 h-3 mr-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                  />
                </svg>
                Edit
              </button>

              <button className="inline-flex items-center px-3 py-1 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                <svg
                  className="w-3 h-3 mr-1"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
                Notes
              </button>

              {lead.status !== "converted" && lead.status !== "lost" && (
                <button className="inline-flex items-center px-3 py-1 border border-transparent shadow-sm text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                  <svg
                    className="w-3 h-3 mr-1"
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
                  Convert
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LeadsFollowUpList;
