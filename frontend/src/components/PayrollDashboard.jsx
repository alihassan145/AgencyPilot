import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";
import PayrollBreakdown from "./PayrollBreakdown";
import PayrollAnalytics from "./PayrollAnalytics";
import api from "../api/client";

const PayrollDashboard = () => {
  const { hasPerm } = usePermissions();
  const [payrollData, setPayrollData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [filters, setFilters] = useState({
    month: "",
    year: "",
    page: 1,
    limit: 10,
  });

  const canViewPayroll =
    hasPerm("payroll-view-self") ||
    hasPerm("payroll-view-team") ||
    hasPerm("payroll-view-all");

  useEffect(() => {
    if (canViewPayroll) {
      fetchPayrollData();
      fetchAnalytics();
    }
  }, [canViewPayroll, filters]);

  const fetchPayrollData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.month) params.month = filters.month;
      if (filters.year) params.year = filters.year;
      params.page = filters.page;
      params.limit = filters.limit;

      const response = await api.get("/payroll/my-details", { params });
      setPayrollData(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to fetch payroll data");
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await api.get("/payroll/analytics");
      setAnalytics(response.data);
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
    }
  };

  const handleExportPayroll = async (format = "csv") => {
    try {
      const response = await api.get("/payroll/export/personal", {
        responseType: "blob",
        params: {
          format,
          months: 12, // Export last 12 months by default
          ...filters,
        },
      });

      const mimeType = format === "csv" ? "text/csv" : "application/json";
      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `my-payroll-history.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to export payroll data");
    }
  };

  const handleViewBreakdown = (recordId) => {
    setSelectedRecordId(recordId);
    setShowBreakdown(true);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to first page when filters change
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  const clearFilters = () => {
    setFilters({
      month: "",
      year: "",
      page: 1,
      limit: 10,
    });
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
    });
  };

  if (!canViewPayroll) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            Access Denied
          </h2>
          <p className="text-gray-600">
            You don't have permission to view payroll information.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <div className="flex items-center">
            <div className="text-red-500 text-xl mr-3">⚠️</div>
            <div>
              <h3 className="text-red-800 font-semibold">Error</h3>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentPayroll = payrollData?.currentPayroll;

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Payroll</h1>
            <p className="text-gray-600 mt-1">
              View your salary details and payment history
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              {showAnalytics ? "Hide Analytics" : "View Analytics"}
            </button>
            <div className="relative">
              <button
                onClick={() => handleExportPayroll("csv")}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Export CSV
              </button>
            </div>
          </div>
        </div>

        {/* Current Month Summary */}
        {currentPayroll && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Current Month -{" "}
              {formatDate(`${currentPayroll.year}-${currentPayroll.month}-01`)}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Gross Pay</div>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(currentPayroll.earnings.total)}
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Deductions</div>
                <div className="text-2xl font-bold text-red-600">
                  {formatCurrency(currentPayroll.deductions.total)}
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Net Pay</div>
                <div className="text-2xl font-bold text-blue-600">
                  {formatCurrency(currentPayroll.netPay)}
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-sm text-gray-600 mb-1">Status</div>
                <div
                  className={`text-sm font-medium px-2 py-1 rounded-full inline-block ${
                    currentPayroll.status === "approved"
                      ? "bg-green-100 text-green-800"
                      : currentPayroll.status === "pending_approval"
                      ? "bg-yellow-100 text-yellow-800"
                      : currentPayroll.status === "paid"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {currentPayroll.status.replace("_", " ").toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Breakdown */}
        {currentPayroll && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Earnings Breakdown */}
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                Earnings Breakdown
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Base Salary</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.earnings.baseSalary)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Overtime</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.earnings.overtime)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Bonuses</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.earnings.bonuses)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Allowances</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.earnings.allowances)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-3 bg-green-50 px-3 rounded-lg">
                  <span className="font-semibold text-green-800">
                    Total Earnings
                  </span>
                  <span className="font-bold text-green-800">
                    {formatCurrency(currentPayroll.earnings.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Deductions Breakdown */}
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <div className="w-2 h-2 bg-red-500 rounded-full mr-3"></div>
                Deductions Breakdown
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Late Penalties</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.deductions.latePenalties)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Leave Deductions</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.deductions.leaveDeductions)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.deductions.tax)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600">Other</span>
                  <span className="font-medium">
                    {formatCurrency(currentPayroll.deductions.other)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-3 bg-red-50 px-3 rounded-lg">
                  <span className="font-semibold text-red-800">
                    Total Deductions
                  </span>
                  <span className="font-bold text-red-800">
                    {formatCurrency(currentPayroll.deductions.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analytics Section */}
        {showAnalytics && <PayrollAnalytics />}

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Filter Payroll History
            </h3>
            <button
              onClick={clearFilters}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Clear Filters
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Month
              </label>
              <select
                value={filters.month}
                onChange={(e) => handleFilterChange("month", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Months</option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(0, i).toLocaleString("default", {
                      month: "long",
                    })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Year
              </label>
              <select
                value={filters.year}
                onChange={(e) => handleFilterChange("year", e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Years</option>
                {Array.from({ length: 5 }, (_, i) => {
                  const year = new Date().getFullYear() - i;
                  return (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Records per page
              </label>
              <select
                value={filters.limit}
                onChange={(e) =>
                  handleFilterChange("limit", parseInt(e.target.value))
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>

        {/* Payroll History */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Payroll History
            </h3>
            {payrollData?.pagination && (
              <div className="text-sm text-gray-600">
                Showing{" "}
                {(payrollData.pagination.current - 1) *
                  payrollData.pagination.limit +
                  1}{" "}
                to{" "}
                {Math.min(
                  payrollData.pagination.current * payrollData.pagination.limit,
                  payrollData.pagination.total
                )}{" "}
                of {payrollData.pagination.total} records
              </div>
            )}
          </div>

          {payrollData?.records && payrollData.records.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-medium text-gray-600">
                        Period
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">
                        Gross Pay
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">
                        Deductions
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">
                        Net Pay
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">
                        Status
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollData.records.map((record) => (
                      <tr
                        key={record._id}
                        className="border-b border-gray-100 hover:bg-gray-50"
                      >
                        <td className="py-3 px-4">
                          {formatDate(`${record.year}-${record.month}-01`)}
                        </td>
                        <td className="py-3 px-4 font-medium text-green-600">
                          {formatCurrency(record.earnings.total)}
                        </td>
                        <td className="py-3 px-4 font-medium text-red-600">
                          {formatCurrency(record.deductions.total)}
                        </td>
                        <td className="py-3 px-4 font-medium text-blue-600">
                          {formatCurrency(record.netPay)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-medium px-2 py-1 rounded-full ${
                              record.status === "approved"
                                ? "bg-green-100 text-green-800"
                                : record.status === "pending_approval"
                                ? "bg-yellow-100 text-yellow-800"
                                : record.status === "paid"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {record.status.replace("_", " ").toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleViewBreakdown(record._id)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {payrollData.pagination && payrollData.pagination.pages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <div className="text-sm text-gray-600">
                    Page {payrollData.pagination.current} of{" "}
                    {payrollData.pagination.pages}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        handlePageChange(payrollData.pagination.current - 1)
                      }
                      disabled={payrollData.pagination.current === 1}
                      className="px-3 py-1 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() =>
                        handlePageChange(payrollData.pagination.current + 1)
                      }
                      disabled={
                        payrollData.pagination.current ===
                        payrollData.pagination.pages
                      }
                      className="px-3 py-1 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <div className="text-gray-400 text-4xl mb-2">📊</div>
              <p className="text-gray-600">No payroll history available</p>
              {(filters.month || filters.year) && (
                <button
                  onClick={clearFilters}
                  className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
                >
                  Clear filters to see all records
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Payroll Breakdown Modal */}
      {showBreakdown && selectedRecordId && (
        <PayrollBreakdown
          recordId={selectedRecordId}
          onClose={() => {
            setShowBreakdown(false);
            setSelectedRecordId(null);
          }}
        />
      )}
    </div>
  );
};

export default PayrollDashboard;
