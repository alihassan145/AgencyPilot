import React, { useState, useEffect } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import LeaveRequestForm from "../../components/LeaveRequestForm";
import LeaveStatusTracker from "../../components/LeaveStatusTracker";

const EmployeeLeaves = () => {
  const { hasPerm } = usePermissions();
  const [leaves, setLeaves] = useState([]);
  const [leaveBalances, setLeaveBalances] = useState({});
  const [loading, setLoading] = useState(true);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [editingLeave, setEditingLeave] = useState(null);
  const [selectedLeave, setSelectedLeave] = useState(null);

  useEffect(() => {
    fetchMyLeaves();
    fetchLeaveBalances();
  }, []);

  const fetchMyLeaves = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/leaves", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setLeaves(data.data || []);
      } else {
        console.error("Failed to fetch leaves");
      }
    } catch (error) {
      console.error("Error fetching leaves:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaveBalances = async () => {
    try {
      // Get current user ID from context or API
      const response = await fetch("/api/leaves/balance/me", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setLeaveBalances(data.data || {});
      }
    } catch (error) {
      console.error("Error fetching leave balances:", error);
    }
  };

  const handleSubmitLeaveRequest = async (formData) => {
    try {
      const response = await fetch("/api/leaves", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setShowRequestForm(false);
        fetchMyLeaves();
        fetchLeaveBalances();
        alert("Leave request submitted successfully!");
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to submit leave request");
      }
    } catch (error) {
      throw error;
    }
  };

  const handleUpdateLeaveRequest = async (formData) => {
    try {
      const response = await fetch(`/api/leaves/${editingLeave._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setEditingLeave(null);
        fetchMyLeaves();
        alert("Leave request updated successfully!");
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to update leave request");
      }
    } catch (error) {
      throw error;
    }
  };

  const handleCancelLeave = async (leaveId) => {
    if (!confirm("Are you sure you want to cancel this leave request?")) {
      return;
    }

    try {
      const response = await fetch(`/api/leaves/${leaveId}/cancel`, {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        fetchMyLeaves();
        alert("Leave request cancelled successfully!");
      } else {
        const error = await response.json();
        alert(error.message || "Failed to cancel leave request");
      }
    } catch (error) {
      console.error("Error cancelling leave:", error);
      alert("Failed to cancel leave request");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "approved":
        return "bg-green-100 text-green-800 border-green-200";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200";
      case "cancelled":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const canEditLeave = (leave) => {
    return leave.status === "pending" && hasPerm("leaves-edit");
  };

  const canCancelLeave = (leave) => {
    return (
      (leave.status === "pending" ||
        (leave.status === "approved" &&
          new Date() < new Date(leave.startDate))) &&
      hasPerm("leaves-edit")
    );
  };

  if (!hasPerm("leaves-view")) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600">
            You don't have permission to view leave information.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">My Leaves</h1>
              <p className="text-gray-600 mt-1">
                Manage your leave requests and view balances
              </p>
            </div>

            {hasPerm("leaves-add") && (
              <button
                onClick={() => setShowRequestForm(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Request Leave
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Leave Balance Cards */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Leave Balance
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(leaveBalances).map(([leaveType, balance]) => (
                  <div
                    key={leaveType}
                    className="bg-white rounded-lg shadow p-4"
                  >
                    <h3 className="text-sm font-medium text-gray-500 capitalize">
                      {leaveType}
                    </h3>
                    <div className="mt-2">
                      <div className="flex justify-between text-sm">
                        <span>Used: {balance.used}</span>
                        <span>Remaining: {balance.remaining}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{
                            width: `${
                              balance.maxAllowed > 0
                                ? (balance.used / balance.maxAllowed) * 100
                                : 0
                            }%`,
                          }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Total: {balance.maxAllowed} days
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Leave Requests */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                My Leave Requests
              </h2>

              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-500 mt-2">
                    Loading leave requests...
                  </p>
                </div>
              ) : leaves.length === 0 ? (
                <div className="bg-white rounded-lg shadow p-8 text-center">
                  <p className="text-gray-500">
                    You haven't submitted any leave requests yet.
                  </p>
                  {hasPerm("leaves-add") && (
                    <button
                      onClick={() => setShowRequestForm(true)}
                      className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Submit Your First Request
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {leaves.map((leave) => (
                    <div
                      key={leave._id}
                      className="bg-white rounded-lg shadow border border-gray-200 p-6"
                    >
                      {/* Header */}
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-medium text-gray-900 capitalize">
                            {leave.leaveType} Leave
                          </h3>
                          <p className="text-sm text-gray-500">
                            {formatDate(leave.startDate)} -{" "}
                            {formatDate(leave.endDate)}• {leave.totalDays} day
                            {leave.totalDays !== 1 ? "s" : ""}
                          </p>
                        </div>

                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(
                            leave.status
                          )}`}
                        >
                          {leave.status.charAt(0).toUpperCase() +
                            leave.status.slice(1)}
                        </span>
                      </div>

                      {/* Reason */}
                      <div className="mb-4">
                        <p className="text-sm font-medium text-gray-500 mb-1">
                          Reason
                        </p>
                        <p className="text-sm text-gray-900">{leave.reason}</p>
                      </div>

                      {/* Status Info */}
                      {leave.status === "rejected" && leave.rejectionReason && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                          <p className="text-sm font-medium text-red-800">
                            Rejection Reason
                          </p>
                          <p className="text-sm text-red-700 mt-1">
                            {leave.rejectionReason}
                          </p>
                        </div>
                      )}

                      {leave.status === "approved" && leave.approvedBy && (
                        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
                          <p className="text-sm text-green-800">
                            Approved by {leave.approvedBy.name} on{" "}
                            {formatDate(leave.approvalDate)}
                          </p>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex justify-between items-center pt-4 border-t">
                        <div className="flex space-x-2">
                          {canEditLeave(leave) && (
                            <button
                              onClick={() => setEditingLeave(leave)}
                              className="px-3 py-1 text-sm font-medium text-blue-600 hover:text-blue-800"
                            >
                              Edit
                            </button>
                          )}
                          {canCancelLeave(leave) && (
                            <button
                              onClick={() => handleCancelLeave(leave._id)}
                              className="px-3 py-1 text-sm font-medium text-red-600 hover:text-red-800"
                            >
                              Cancel
                            </button>
                          )}
                        </div>

                        <button
                          onClick={() => setSelectedLeave(leave)}
                          className="px-3 py-1 text-sm font-medium text-gray-600 hover:text-gray-800"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {selectedLeave && (
              <div className="sticky top-8">
                <LeaveStatusTracker leave={selectedLeave} />
              </div>
            )}
          </div>
        </div>

        {/* Leave Request Form Modal */}
        {showRequestForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
              <LeaveRequestForm
                onSubmit={handleSubmitLeaveRequest}
                onCancel={() => setShowRequestForm(false)}
              />
            </div>
          </div>
        )}

        {/* Edit Leave Form Modal */}
        {editingLeave && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
              <LeaveRequestForm
                initialData={editingLeave}
                isEditing={true}
                onSubmit={handleUpdateLeaveRequest}
                onCancel={() => setEditingLeave(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeLeaves;
