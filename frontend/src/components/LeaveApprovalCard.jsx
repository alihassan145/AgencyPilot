import React, { useState } from "react";
import { usePermissions } from "../hooks/usePermissions";

const LeaveApprovalCard = ({ leave, onApprove, onReject, onAddComment }) => {
  const { hasPerm } = usePermissions();
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [showRejectionForm, setShowRejectionForm] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [approvalComments, setApprovalComments] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const getLeaveTypeColor = (leaveType) => {
    switch (leaveType) {
      case "sick":
        return "bg-red-100 text-red-800";
      case "casual":
        return "bg-blue-100 text-blue-800";
      case "annual":
        return "bg-green-100 text-green-800";
      case "maternity":
      case "paternity":
        return "bg-purple-100 text-purple-800";
      case "emergency":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleApprove = async () => {
    setIsSubmitting(true);
    try {
      await onApprove(leave._id, approvalComments);
      setShowApprovalForm(false);
      setApprovalComments("");
    } catch (error) {
      console.error("Error approving leave:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert("Rejection reason is required");
      return;
    }

    setIsSubmitting(true);
    try {
      await onReject(leave._id, rejectionReason);
      setShowRejectionForm(false);
      setRejectionReason("");
    } catch (error) {
      console.error("Error rejecting leave:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) {
      alert("Comment cannot be empty");
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddComment(leave._id, comment);
      setShowCommentForm(false);
      setComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canApprove = hasPerm("leaves-approve") && leave.status === "pending";
  const canComment = hasPerm("leaves-view");

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-4">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-medium text-sm">
                {leave.employeeId?.name?.charAt(0) || "U"}
              </span>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">
              {leave.employeeId?.name || "Unknown Employee"}
            </h3>
            <p className="text-sm text-gray-500">{leave.employeeId?.email}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span
            className={`px-2 py-1 text-xs font-medium rounded-full border ${getLeaveTypeColor(
              leave.leaveType
            )}`}
          >
            {leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1)}
          </span>
          <span
            className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(
              leave.status
            )}`}
          >
            {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
          </span>
        </div>
      </div>

      {/* Leave Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-sm font-medium text-gray-500">Start Date</p>
          <p className="text-sm text-gray-900">{formatDate(leave.startDate)}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">End Date</p>
          <p className="text-sm text-gray-900">{formatDate(leave.endDate)}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">Duration</p>
          <p className="text-sm text-gray-900">
            {leave.totalDays} day{leave.totalDays !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {/* Reason */}
      <div className="mb-4">
        <p className="text-sm font-medium text-gray-500 mb-1">Reason</p>
        <p className="text-sm text-gray-900 bg-gray-50 p-3 rounded-md">
          {leave.reason}
        </p>
      </div>

      {/* Emergency and Notice Indicators */}
      {(leave.isEmergency || !leave.hasNotice) && (
        <div className="flex space-x-2 mb-4">
          {leave.isEmergency && (
            <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-full">
              Emergency Leave
            </span>
          )}
          {!leave.hasNotice && (
            <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
              No Prior Notice
            </span>
          )}
        </div>
      )}

      {/* Applied Date */}
      <div className="mb-4">
        <p className="text-xs text-gray-500">
          Applied on {formatDate(leave.appliedDate)}
        </p>
      </div>

      {/* Approval/Rejection Info */}
      {leave.status !== "pending" && (
        <div className="mb-4 p-3 bg-gray-50 rounded-md">
          <p className="text-sm font-medium text-gray-700">
            {leave.status === "approved" ? "Approved" : "Rejected"} by{" "}
            {leave.approvedBy?.name}
          </p>
          {leave.approvalDate && (
            <p className="text-xs text-gray-500">
              on {formatDate(leave.approvalDate)}
            </p>
          )}
          {leave.rejectionReason && (
            <p className="text-sm text-red-600 mt-1">
              <strong>Reason:</strong> {leave.rejectionReason}
            </p>
          )}
        </div>
      )}

      {/* Comments */}
      {leave.comments && leave.comments.length > 0 && (
        <div className="mb-4">
          <p className="text-sm font-medium text-gray-700 mb-2">Comments</p>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {leave.comments.map((comment, index) => (
              <div key={index} className="bg-gray-50 p-2 rounded text-sm">
                <p className="text-gray-900">{comment.comment}</p>
                <p className="text-xs text-gray-500 mt-1">
                  by {comment.userId?.name} on {formatDate(comment.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {(canApprove || canComment) && (
        <div className="flex flex-wrap gap-2 pt-4 border-t">
          {canApprove && (
            <>
              <button
                onClick={() => setShowApprovalForm(true)}
                className="px-3 py-1 text-sm font-medium text-white bg-green-600 rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                disabled={isSubmitting}
              >
                Approve
              </button>
              <button
                onClick={() => setShowRejectionForm(true)}
                className="px-3 py-1 text-sm font-medium text-white bg-red-600 rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                disabled={isSubmitting}
              >
                Reject
              </button>
            </>
          )}
          {canComment && (
            <button
              onClick={() => setShowCommentForm(true)}
              className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isSubmitting}
            >
              Add Comment
            </button>
          )}
        </div>
      )}

      {/* Approval Form */}
      {showApprovalForm && (
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
          <h4 className="text-sm font-medium text-green-800 mb-2">
            Approve Leave Request
          </h4>
          <textarea
            value={approvalComments}
            onChange={(e) => setApprovalComments(e.target.value)}
            placeholder="Optional comments..."
            className="w-full px-3 py-2 text-sm border border-green-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
            rows={2}
          />
          <div className="flex justify-end space-x-2 mt-2">
            <button
              onClick={() => setShowApprovalForm(false)}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              onClick={handleApprove}
              className="px-3 py-1 text-sm font-medium text-white bg-green-600 rounded hover:bg-green-700 disabled:opacity-50"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Approving..." : "Confirm Approval"}
            </button>
          </div>
        </div>
      )}

      {/* Rejection Form */}
      {showRejectionForm && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <h4 className="text-sm font-medium text-red-800 mb-2">
            Reject Leave Request
          </h4>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Reason for rejection (required)..."
            className="w-full px-3 py-2 text-sm border border-red-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
            rows={2}
            required
          />
          <div className="flex justify-end space-x-2 mt-2">
            <button
              onClick={() => setShowRejectionForm(false)}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              onClick={handleReject}
              className="px-3 py-1 text-sm font-medium text-white bg-red-600 rounded hover:bg-red-700 disabled:opacity-50"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Rejecting..." : "Confirm Rejection"}
            </button>
          </div>
        </div>
      )}

      {/* Comment Form */}
      {showCommentForm && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
          <h4 className="text-sm font-medium text-blue-800 mb-2">
            Add Comment
          </h4>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Your comment..."
            className="w-full px-3 py-2 text-sm border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={2}
          />
          <div className="flex justify-end space-x-2 mt-2">
            <button
              onClick={() => setShowCommentForm(false)}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              onClick={handleAddComment}
              className="px-3 py-1 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Adding..." : "Add Comment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveApprovalCard;
