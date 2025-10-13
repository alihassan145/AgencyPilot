import React, { useState, useEffect } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import LeaveRequestForm from "../../components/LeaveRequestForm";
import LeaveApprovalCard from "../../components/LeaveApprovalCard";
import LeaveStatusTracker from "../../components/LeaveStatusTracker";
import LeaveNotifications from "../../components/LeaveNotifications";
import LeaveCalendar from "../../components/LeaveCalendar";
import LeaveSummaryDashboard from "../../components/LeaveSummaryDashboard";
import LeaveBalanceTracker from "../../components/LeaveBalanceTracker";

const AdminLeaves = () => {
  const { hasPerm } = usePermissions();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [filters, setFilters] = useState({
    status: "all",
    leaveType: "all",
    employeeId: "",
    startDate: "",
    endDate: "",
  });
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
  });

  useEffect(() => {
    fetchLeaves();
    fetchLeaveStats();
  }, [filters]);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();

      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== "all") {
          queryParams.append(key, value);
        }
      });

      const response = await fetch(`/api/leaves?${queryParams.toString()}`, {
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

  const fetchLeaveStats = async () => {
    try {
      const response = await fetch("/api/leaves/statistics", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.data || {});
      }
    } catch (error) {
      console.error("Error fetching leave stats:", error);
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
        fetchLeaves();
        fetchLeaveStats();
        alert("Leave request submitted successfully!");
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to submit leave request");
      }
    } catch (error) {
      throw error;
    }
  };

  const handleApproveLeave = async (leaveId, comments) => {
    try {
      const response = await fetch(`/api/leaves/${leaveId}/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ comments }),
      });

      if (response.ok) {
        fetchLeaves();
        fetchLeaveStats();
        alert("Leave request approved successfully!");
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to approve leave request");
      }
    } catch (error) {
      console.error("Error approving leave:", error);
      alert("Failed to approve leave request");
    }
  };

  const handleRejectLeave = async (leaveId, rejectionReason) => {
    try {
      const response = await fetch(`/api/leaves/${leaveId}/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ rejectionReason }),
      });

      if (response.ok) {
        fetchLeaves();
        fetchLeaveStats();
        alert("Leave request rejected successfully!");
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to reject leave request");
      }
    } catch (error) {
      console.error("Error rejecting leave:", error);
      alert("Failed to reject leave request");
    }
  };

  const handleAddComment = async (leaveId, comment) => {
    try {
      const response = await fetch(`/api/leaves/${leaveId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ comment }),
      });

      if (response.ok) {
        fetchLeaves();
        alert("Comment added successfully!");
      } else {
        const error = await response.json();
        throw new Error(error.message || "Failed to add comment");
      }
    } catch (error) {
      console.error("Error adding comment:", error);
      alert("Failed to add comment");
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleNotificationClick = (leave) => {
    if (leave) {
      setSelectedLeave(leave);
    } else {
      // Show all pending requests
      setFilters((prev) => ({ ...prev, status: "pending" }));
    }
  };

  if (!hasPerm("leaves-view")) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Access Denied
          </h2>
          <p className="text-gray-600">
            You don't have permission to view leave management.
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
              <h1 className="text-2xl font-bold text-gray-900">
                Leave Management
              </h1>
              <p className="text-gray-600 mt-1">
                Manage employee leave requests and approvals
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

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-blue-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">
                  Total Requests
                </p>
                <p className="text-2xl font-semibold text-gray-900">
                  {stats.totalRequests}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-yellow-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Pending</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {stats.pendingRequests}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-green-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Approved</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {stats.approvedRequests}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-red-600"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Rejected</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {stats.rejectedRequests}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Filters */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Filters
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={filters.status}
                    onChange={(e) =>
                      handleFilterChange("status", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Leave Type
                  </label>
                  <select
                    value={filters.leaveType}
                    onChange={(e) =>
                      handleFilterChange("leaveType", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Types</option>
                    <option value="casual">Casual</option>
                    <option value="sick">Sick</option>
                    <option value="annual">Annual</option>
                    <option value="maternity">Maternity</option>
                    <option value="paternity">Paternity</option>
                    <option value="emergency">Emergency</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date Range
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="date"
                      value={filters.startDate}
                      onChange={(e) =>
                        handleFilterChange("startDate", e.target.value)
                      }
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="date"
                      value={filters.endDate}
                      onChange={(e) =>
                        handleFilterChange("endDate", e.target.value)
                      }
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Leave Requests */}
            <div>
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
                    No leave requests found matching your filters.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {leaves.map((leave) => (
                    <LeaveApprovalCard
                      key={leave._id}
                      leave={leave}
                      onApprove={handleApproveLeave}
                      onReject={handleRejectLeave}
                      onAddComment={handleAddComment}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="space-y-6">
              {/* Notifications */}
              {hasPerm("leaves-approve") && (
                <div className="bg-white rounded-lg shadow p-6">
                  <LeaveNotifications
                    onNotificationClick={handleNotificationClick}
                  />
                </div>
              )}

              {/* Selected Leave Details */}
              {selectedLeave && (
                <div>
                  <LeaveStatusTracker leave={selectedLeave} />
                </div>
              )}
            </div>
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
      </div>
    </div>
  );
};

export default AdminLeaves;
