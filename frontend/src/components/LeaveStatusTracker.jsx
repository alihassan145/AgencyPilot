import React from "react";

const LeaveStatusTracker = ({ leave }) => {
  const getStatusSteps = () => {
    const steps = [
      {
        id: "submitted",
        name: "Submitted",
        description: "Leave request submitted",
        completed: true,
        date: leave.appliedDate,
      },
      {
        id: "pending",
        name: "Under Review",
        description: "Waiting for manager approval",
        completed: leave.status !== "pending",
        current: leave.status === "pending",
        date: null,
      },
    ];

    if (leave.status === "approved") {
      steps.push({
        id: "approved",
        name: "Approved",
        description: `Approved by ${leave.approvedBy?.name}`,
        completed: true,
        date: leave.approvalDate,
      });
    } else if (leave.status === "rejected") {
      steps.push({
        id: "rejected",
        name: "Rejected",
        description: `Rejected by ${leave.approvedBy?.name}`,
        completed: true,
        rejected: true,
        date: leave.approvalDate,
      });
    } else if (leave.status === "cancelled") {
      steps.push({
        id: "cancelled",
        name: "Cancelled",
        description: "Cancelled by employee",
        completed: true,
        cancelled: true,
        date: leave.updatedAt,
      });
    }

    return steps;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const steps = getStatusSteps();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Leave Status</h3>

      <div className="flow-root">
        <ul className="-mb-8">
          {steps.map((step, stepIdx) => (
            <li key={step.id}>
              <div className="relative pb-8">
                {stepIdx !== steps.length - 1 ? (
                  <span
                    className={`absolute top-4 left-4 -ml-px h-full w-0.5 ${
                      step.completed ? "bg-green-500" : "bg-gray-300"
                    }`}
                    aria-hidden="true"
                  />
                ) : null}
                <div className="relative flex space-x-3">
                  <div>
                    {step.completed ? (
                      <span
                        className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                          step.rejected
                            ? "bg-red-500"
                            : step.cancelled
                            ? "bg-gray-500"
                            : "bg-green-500"
                        }`}
                      >
                        {step.rejected ? (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                        ) : step.cancelled ? (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                              clipRule="evenodd"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="h-5 w-5 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </span>
                    ) : step.current ? (
                      <span className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center ring-8 ring-white">
                        <span className="h-2 w-2 bg-white rounded-full" />
                      </span>
                    ) : (
                      <span className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center ring-8 ring-white">
                        <span className="h-2 w-2 bg-white rounded-full" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 pt-1.5">
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          step.completed
                            ? step.rejected
                              ? "text-red-600"
                              : step.cancelled
                              ? "text-gray-600"
                              : "text-green-600"
                            : step.current
                            ? "text-blue-600"
                            : "text-gray-500"
                        }`}
                      >
                        {step.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {step.description}
                      </p>
                      {step.date && (
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(step.date)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Additional Information */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="font-medium text-gray-700">Leave Type</p>
            <p className="text-gray-600 capitalize">{leave.leaveType}</p>
          </div>
          <div>
            <p className="font-medium text-gray-700">Duration</p>
            <p className="text-gray-600">
              {leave.totalDays} day{leave.totalDays !== 1 ? "s" : ""}
            </p>
          </div>
          <div>
            <p className="font-medium text-gray-700">Start Date</p>
            <p className="text-gray-600">
              {new Date(leave.startDate).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="font-medium text-gray-700">End Date</p>
            <p className="text-gray-600">
              {new Date(leave.endDate).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Special Indicators */}
        {(leave.isEmergency || !leave.hasNotice) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {leave.isEmergency && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                Emergency Leave
              </span>
            )}
            {!leave.hasNotice && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                No Prior Notice
              </span>
            )}
          </div>
        )}

        {/* Rejection Reason */}
        {leave.status === "rejected" && leave.rejectionReason && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm font-medium text-red-800">Rejection Reason</p>
            <p className="text-sm text-red-700 mt-1">{leave.rejectionReason}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaveStatusTracker;
