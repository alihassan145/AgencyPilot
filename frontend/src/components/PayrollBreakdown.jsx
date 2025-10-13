import React, { useState, useEffect } from "react";
import api from "../api/client";

const PayrollBreakdown = ({ recordId, onClose }) => {
  const [breakdown, setBreakdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (recordId) {
      fetchBreakdown();
    }
  }, [recordId]);

  const fetchBreakdown = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/payroll/breakdown/${recordId}`);
      setBreakdown(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to fetch payroll breakdown"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-6 bg-gray-200 rounded w-1/3"></div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-red-500 text-4xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!breakdown) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Payroll Breakdown
            </h2>
            <p className="text-gray-600">
              {breakdown.employee.name} - {breakdown.period.periodDisplay}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Employee Info */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-600">Employee</div>
              <div className="font-medium">{breakdown.employee.name}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Role</div>
              <div className="font-medium capitalize">
                {breakdown.employee.role}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Department</div>
              <div className="font-medium">
                {breakdown.employee.department || "N/A"}
              </div>
            </div>
          </div>
        </div>

        {/* Net Pay Summary */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-6 border border-blue-200">
          <div className="text-center">
            <div className="text-sm text-blue-600 mb-2">Net Pay</div>
            <div className="text-4xl font-bold text-blue-800">
              {formatCurrency(breakdown.netPay)}
            </div>
            <div className="text-sm text-blue-600 mt-2">
              Status:{" "}
              <span
                className={`font-medium ${
                  breakdown.status === "approved"
                    ? "text-green-600"
                    : breakdown.status === "pending_approval"
                    ? "text-yellow-600"
                    : breakdown.status === "paid"
                    ? "text-blue-600"
                    : "text-gray-600"
                }`}
              >
                {breakdown.status.replace("_", " ").toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Earnings Section */}
          <div className="bg-white border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-green-800 mb-4 flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              Earnings
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Base Salary</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(breakdown.earnings.baseSalary)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Overtime</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(breakdown.earnings.overtime)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Bonuses</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(breakdown.earnings.bonuses)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Allowances</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(breakdown.earnings.allowances)}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-green-50 px-3 rounded-lg">
                <span className="font-semibold text-green-800">
                  Total Earnings
                </span>
                <span className="font-bold text-green-800 text-lg">
                  {formatCurrency(breakdown.earnings.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Deductions Section */}
          <div className="bg-white border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-red-800 mb-4 flex items-center">
              <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
              Deductions
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Late Penalties</span>
                <span className="font-medium text-red-600">
                  {formatCurrency(breakdown.deductions.latePenalties)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Leave Deductions</span>
                <span className="font-medium text-red-600">
                  {formatCurrency(breakdown.deductions.leaveDeductions)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Tax</span>
                <span className="font-medium text-red-600">
                  {formatCurrency(breakdown.deductions.tax)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Other</span>
                <span className="font-medium text-red-600">
                  {formatCurrency(breakdown.deductions.other)}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-red-50 px-3 rounded-lg">
                <span className="font-semibold text-red-800">
                  Total Deductions
                </span>
                <span className="font-bold text-red-800 text-lg">
                  {formatCurrency(breakdown.deductions.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance & Leave Data */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Attendance Data */}
          <div className="bg-white border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
              <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
              Attendance Summary
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Working Days</span>
                <span className="font-medium">
                  {breakdown.attendanceData.totalWorkingDays}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Present Days</span>
                <span className="font-medium text-green-600">
                  {breakdown.attendanceData.presentDays}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Absent Days</span>
                <span className="font-medium text-red-600">
                  {breakdown.attendanceData.absentDays}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Half Days</span>
                <span className="font-medium text-yellow-600">
                  {breakdown.attendanceData.halfDays}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Late Minutes</span>
                <span className="font-medium text-orange-600">
                  {breakdown.attendanceData.lateMinutes}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Overtime Minutes</span>
                <span className="font-medium text-blue-600">
                  {breakdown.attendanceData.overtimeMinutes}
                </span>
              </div>
            </div>
          </div>

          {/* Leave Data */}
          <div className="bg-white border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-purple-800 mb-4 flex items-center">
              <div className="w-3 h-3 bg-purple-500 rounded-full mr-3"></div>
              Leave Summary
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Approved Leaves</span>
                <span className="font-medium text-green-600">
                  {breakdown.leaveData.approvedLeaves}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Unapproved Leaves</span>
                <span className="font-medium text-yellow-600">
                  {breakdown.leaveData.unapprovedLeaves}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">No Notice Leaves</span>
                <span className="font-medium text-red-600">
                  {breakdown.leaveData.noNoticeLeaves}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Processing Info */}
        <div className="bg-gray-50 rounded-lg p-4 mt-6">
          <div className="text-sm text-gray-600 mb-2">
            Processing Information
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-gray-600">Processed Date: </span>
              <span className="font-medium">
                {breakdown.processedAt
                  ? formatDate(breakdown.processedAt)
                  : "Not processed"}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Processed By: </span>
              <span className="font-medium">
                {breakdown.processedBy?.name || "System"}
              </span>
            </div>
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PayrollBreakdown;
