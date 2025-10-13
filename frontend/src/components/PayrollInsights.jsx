import React, { useState, useEffect } from "react";
import api from "../api/client";

const PayrollInsights = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const response = await api.get("/payroll/my-summary");
      setInsights(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to fetch insights");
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

  const calculateGrowth = (current, previous) => {
    if (!previous || previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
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

  if (!insights) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
        <div className="text-gray-400 text-6xl mb-4">📊</div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">
          No Data Available
        </h2>
        <p className="text-gray-600">
          No payroll insights available at this time.
        </p>
      </div>
    );
  }

  const { summary, recentTrends } = insights;
  const currentTrend = recentTrends[recentTrends.length - 1];
  const previousTrend = recentTrends[recentTrends.length - 2];
  const growth = previousTrend
    ? calculateGrowth(currentTrend?.netPay, previousTrend.netPay)
    : 0;

  return (
    <div className="space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-blue-600 mb-1">Average Net Pay</div>
              <div className="text-2xl font-bold text-blue-800">
                {formatCurrency(summary.averageNetPay)}
              </div>
              {growth !== 0 && (
                <div
                  className={`text-xs mt-1 ${
                    growth > 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {growth > 0 ? "↗" : "↘"} {Math.abs(growth).toFixed(1)}% from
                  last month
                </div>
              )}
            </div>
            <div className="text-blue-500 text-3xl">💰</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-green-600 mb-1">Highest Pay</div>
              <div className="text-2xl font-bold text-green-800">
                {formatCurrency(summary.highestPay)}
              </div>
              <div className="text-xs text-green-600 mt-1">
                Best month in last 6 months
              </div>
            </div>
            <div className="text-green-500 text-3xl">📈</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-purple-600 mb-1">Total Earnings</div>
              <div className="text-2xl font-bold text-purple-800">
                {formatCurrency(summary.totalEarnings)}
              </div>
              <div className="text-xs text-purple-600 mt-1">Last 6 months</div>
            </div>
            <div className="text-purple-500 text-3xl">💎</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-50 to-orange-100 rounded-xl p-6 border border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-orange-600 mb-1">
                Total Deductions
              </div>
              <div className="text-2xl font-bold text-orange-800">
                {formatCurrency(summary.totalDeductions)}
              </div>
              <div className="text-xs text-orange-600 mt-1">Last 6 months</div>
            </div>
            <div className="text-orange-500 text-3xl">📉</div>
          </div>
        </div>
      </div>

      {/* Payroll Trends */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">
          Payroll Trends (Last 6 Months)
        </h3>
        <div className="space-y-4">
          {recentTrends.map((trend, index) => {
            const isLatest = index === recentTrends.length - 1;
            const maxPay = Math.max(...recentTrends.map((t) => t.netPay));
            const percentage = (trend.netPay / maxPay) * 100;

            return (
              <div
                key={index}
                className={`flex items-center justify-between p-4 rounded-lg ${
                  isLatest ? "bg-blue-50 border border-blue-200" : "bg-gray-50"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`text-sm font-medium w-20 ${
                      isLatest ? "text-blue-700" : "text-gray-700"
                    }`}
                  >
                    {getMonthName(trend.month)} {trend.year}
                    {isLatest && (
                      <span className="text-xs block text-blue-600">
                        Current
                      </span>
                    )}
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
                      <span
                        className={`font-medium ${
                          isLatest ? "text-blue-700" : "text-blue-600"
                        }`}
                      >
                        {formatCurrency(trend.netPay)}
                      </span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600">Deductions: </span>
                      <span className="font-medium text-red-600">
                        {formatCurrency(trend.deductions)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="w-32 bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full ${
                      isLatest ? "bg-blue-500" : "bg-gray-400"
                    }`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Performance Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Earnings Analysis */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
            Earnings Analysis
          </h3>
          <div className="space-y-4">
            <div className="bg-green-50 rounded-lg p-4">
              <div className="text-sm text-green-600 mb-2">
                Consistency Score
              </div>
              <div className="text-2xl font-bold text-green-800">
                {summary.totalRecords > 1 ? (
                  <>
                    {(
                      ((summary.totalRecords -
                        Math.abs(summary.highestPay - summary.lowestPay) /
                          summary.averageNetPay) /
                        summary.totalRecords) *
                      100
                    ).toFixed(0)}
                    %
                  </>
                ) : (
                  "N/A"
                )}
              </div>
              <div className="text-xs text-green-600 mt-1">
                Based on pay variation
              </div>
            </div>

            {summary.totalRecords > 1 && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Pay Range:</span>
                  <span className="font-medium">
                    {formatCurrency(summary.lowestPay)} -{" "}
                    {formatCurrency(summary.highestPay)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Variation:</span>
                  <span className="font-medium">
                    {formatCurrency(summary.highestPay - summary.lowestPay)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recommendations */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <div className="w-3 h-3 bg-purple-500 rounded-full mr-3"></div>
            Recommendations
          </h3>
          <div className="space-y-3">
            {growth > 5 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-start">
                  <div className="text-green-500 text-lg mr-2">✅</div>
                  <div>
                    <div className="text-sm font-medium text-green-800">
                      Great Progress!
                    </div>
                    <div className="text-xs text-green-600">
                      Your pay increased by {growth.toFixed(1)}% last month.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {growth < -5 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start">
                  <div className="text-yellow-500 text-lg mr-2">⚠️</div>
                  <div>
                    <div className="text-sm font-medium text-yellow-800">
                      Pay Decreased
                    </div>
                    <div className="text-xs text-yellow-600">
                      Consider reviewing attendance and performance.
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-start">
                <div className="text-blue-500 text-lg mr-2">💡</div>
                <div>
                  <div className="text-sm font-medium text-blue-800">
                    Track Your Progress
                  </div>
                  <div className="text-xs text-blue-600">
                    Export your payroll history to analyze trends over time.
                  </div>
                </div>
              </div>
            </div>

            {summary.totalDeductions > summary.totalEarnings * 0.3 && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <div className="flex items-start">
                  <div className="text-orange-500 text-lg mr-2">📊</div>
                  <div>
                    <div className="text-sm font-medium text-orange-800">
                      High Deductions
                    </div>
                    <div className="text-xs text-orange-600">
                      Deductions are{" "}
                      {(
                        (summary.totalDeductions / summary.totalEarnings) *
                        100
                      ).toFixed(0)}
                      % of earnings. Consider improving attendance.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PayrollInsights;
