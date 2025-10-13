import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";
import api from "../api/client";

const PayrollAnalytics = () => {
  const { hasPerm } = usePermissions();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMonths, setSelectedMonths] = useState(6);

  const canViewAnalytics =
    hasPerm("payroll-view-self") ||
    hasPerm("payroll-view-team") ||
    hasPerm("payroll-view-all");

  useEffect(() => {
    if (canViewAnalytics) {
      fetchAnalytics();
    }
  }, [canViewAnalytics, selectedMonths]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await api.get("/payroll/analytics", {
        params: { months: selectedMonths },
      });
      setAnalytics(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to fetch analytics");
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

  const formatPercentage = (value) => {
    return `${(value || 0).toFixed(1)}%`;
  };

  const getMonthName = (monthNum) => {
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return months[monthNum - 1] || "";
  };

  if (!canViewAnalytics) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">
          Access Denied
        </h2>
        <p className="text-gray-600">
          You don't have permission to view payroll analytics.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-64 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6">
        <div className="flex items-center">
          <div className="text-red-500 text-xl mr-3">⚠️</div>
          <div>
            <h3 className="text-red-800 font-semibold">Error</h3>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics || analytics.summary.totalRecords === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
        <div className="text-gray-400 text-6xl mb-4">📊</div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">
          No Data Available
        </h2>
        <p className="text-gray-600">
          No payroll data found for the selected period.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Payroll Analytics
          </h2>
          <p className="text-gray-600 mt-1">
            Insights and trends from your payroll data
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-600">Period:</label>
          <select
            value={selectedMonths}
            onChange={(e) => setSelectedMonths(parseInt(e.target.value))}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value={3}>Last 3 months</option>
            <option value={6}>Last 6 months</option>
            <option value={12}>Last 12 months</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-blue-600 mb-1">Average Net Pay</div>
              <div className="text-2xl font-bold text-blue-800">
                {formatCurrency(analytics.summary.averageNetPay)}
              </div>
            </div>
            <div className="text-blue-500 text-3xl">💰</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-green-600 mb-1">Total Earnings</div>
              <div className="text-2xl font-bold text-green-800">
                {formatCurrency(analytics.summary.totalEarnings)}
              </div>
            </div>
            <div className="text-green-500 text-3xl">📈</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-red-600 mb-1">Total Deductions</div>
              <div className="text-2xl font-bold text-red-800">
                {formatCurrency(analytics.summary.totalDeductions)}
              </div>
            </div>
            <div className="text-red-500 text-3xl">📉</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-purple-600 mb-1">
                Payroll Records
              </div>
              <div className="text-2xl font-bold text-purple-800">
                {analytics.summary.totalRecords}
              </div>
            </div>
            <div className="text-purple-500 text-3xl">📋</div>
          </div>
        </div>
      </div>

      {/* Trends Chart */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">
          Payroll Trends
        </h3>
        <div className="space-y-4">
          {analytics.trends.map((trend, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-4">
                <div className="text-sm font-medium text-gray-700 w-20">
                  {getMonthName(trend.month)} {trend.year}
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-sm">
                    <span className="text-gray-600">Gross: </span>
                    <span className="font-medium text-green-600">
                      {formatCurrency(trend.grossPay)}
                    </span>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-600">Net: </span>
                    <span className="font-medium text-blue-600">
                      {formatCurrency(trend.netPay)}
                    </span>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-600">Attendance: </span>
                    <span className="font-medium text-purple-600">
                      {formatPercentage(trend.attendancePercentage)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="w-32 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      (trend.netPay / analytics.summary.averageNetPay) * 50
                    )}%`,
                  }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Breakdown Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Earnings Breakdown */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
            Average Earnings Breakdown
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Base Salary</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.earnings.baseSalary /
                          (analytics.breakdown.earnings.baseSalary +
                            analytics.breakdown.earnings.overtime +
                            analytics.breakdown.earnings.bonuses +
                            analytics.breakdown.earnings.allowances)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-green-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.earnings.baseSalary)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Overtime</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.earnings.overtime /
                          (analytics.breakdown.earnings.baseSalary +
                            analytics.breakdown.earnings.overtime +
                            analytics.breakdown.earnings.bonuses +
                            analytics.breakdown.earnings.allowances)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-blue-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.earnings.overtime)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Bonuses</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.earnings.bonuses /
                          (analytics.breakdown.earnings.baseSalary +
                            analytics.breakdown.earnings.overtime +
                            analytics.breakdown.earnings.bonuses +
                            analytics.breakdown.earnings.allowances)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-purple-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.earnings.bonuses)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Allowances</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-yellow-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.earnings.allowances /
                          (analytics.breakdown.earnings.baseSalary +
                            analytics.breakdown.earnings.overtime +
                            analytics.breakdown.earnings.bonuses +
                            analytics.breakdown.earnings.allowances)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-yellow-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.earnings.allowances)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Deductions Breakdown */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
            Average Deductions Breakdown
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Late Penalties</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.deductions.latePenalties /
                          (analytics.breakdown.deductions.latePenalties +
                            analytics.breakdown.deductions.leaveDeductions +
                            analytics.breakdown.deductions.tax +
                            analytics.breakdown.deductions.other)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-red-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.deductions.latePenalties)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Leave Deductions</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-orange-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.deductions.leaveDeductions /
                          (analytics.breakdown.deductions.latePenalties +
                            analytics.breakdown.deductions.leaveDeductions +
                            analytics.breakdown.deductions.tax +
                            analytics.breakdown.deductions.other)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-orange-600 w-20 text-right">
                  {formatCurrency(
                    analytics.breakdown.deductions.leaveDeductions
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Tax</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-indigo-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.deductions.tax /
                          (analytics.breakdown.deductions.latePenalties +
                            analytics.breakdown.deductions.leaveDeductions +
                            analytics.breakdown.deductions.tax +
                            analytics.breakdown.deductions.other)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-indigo-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.deductions.tax)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Other</span>
              <div className="flex items-center gap-3">
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-gray-500 h-2 rounded-full"
                    style={{
                      width: `${
                        (analytics.breakdown.deductions.other /
                          (analytics.breakdown.deductions.latePenalties +
                            analytics.breakdown.deductions.leaveDeductions +
                            analytics.breakdown.deductions.tax +
                            analytics.breakdown.deductions.other)) *
                        100
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="font-medium text-gray-600 w-20 text-right">
                  {formatCurrency(analytics.breakdown.deductions.other)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Insights */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200">
        <h3 className="text-lg font-semibold text-indigo-900 mb-4">
          💡 Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg p-4">
            <div className="text-sm text-indigo-600 mb-1">Highest Net Pay</div>
            <div className="font-bold text-indigo-800">
              {analytics.trends.length > 0
                ? formatCurrency(
                    Math.max(...analytics.trends.map((t) => t.netPay))
                  )
                : "N/A"}
            </div>
          </div>
          <div className="bg-white rounded-lg p-4">
            <div className="text-sm text-indigo-600 mb-1">
              Average Attendance
            </div>
            <div className="font-bold text-indigo-800">
              {analytics.trends.length > 0
                ? formatPercentage(
                    analytics.trends.reduce(
                      (sum, t) => sum + t.attendancePercentage,
                      0
                    ) / analytics.trends.length
                  )
                : "N/A"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayrollAnalytics;
