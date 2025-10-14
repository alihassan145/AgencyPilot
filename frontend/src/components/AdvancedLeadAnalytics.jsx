import React, { useState, useEffect } from "react";
import { StandardButton } from "./StandardButton";
import { LoadingStates } from "./LoadingStates";
import { apiClient } from "../api/client";

const AdvancedLeadAnalytics = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState("conversion");
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: "",
  });
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    conversion: null,
    roi: null,
    optimization: null,
    dashboard: null,
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    loadAnalyticsData();
  }, [activeTab, dateRange]);

  const loadAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const queryParams = new URLSearchParams();
      if (dateRange.startDate)
        queryParams.append("startDate", dateRange.startDate);
      if (dateRange.endDate) queryParams.append("endDate", dateRange.endDate);

      let endpoint = "";
      switch (activeTab) {
        case "conversion":
          endpoint = `/leads/analytics/conversion?${queryParams}`;
          break;
        case "roi":
          endpoint = `/leads/analytics/roi?${queryParams}`;
          break;
        case "optimization":
          endpoint = "/leads/analytics/assignment-optimization";
          break;
        case "dashboard":
          endpoint = `/leads/analytics/dashboard?${queryParams}`;
          break;
        default:
          return;
      }

      const response = await apiClient.get(endpoint);
      setData((prev) => ({
        ...prev,
        [activeTab]: response.data.data,
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (field, value) => {
    setDateRange((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const clearDateRange = () => {
    setDateRange({
      startDate: "",
      endDate: "",
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatPercentage = (value) => {
    return `${(value || 0).toFixed(1)}%`;
  };

  const renderConversionAnalytics = () => {
    const conversionData = data.conversion;
    if (!conversionData) return <LoadingStates.LoadingSpinner />;

    return (
      <div className="space-y-6">
        {/* Overall Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-blue-600">Total Leads</div>
            <div className="text-2xl font-bold text-blue-900">
              {conversionData.overall?.totalLeads || 0}
            </div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-green-600">Converted</div>
            <div className="text-2xl font-bold text-green-900">
              {conversionData.overall?.convertedLeads || 0}
            </div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-purple-600">
              Conversion Rate
            </div>
            <div className="text-2xl font-bold text-purple-900">
              {formatPercentage(conversionData.overall?.conversionRate)}
            </div>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-orange-600">
              Avg. Conversion Time
            </div>
            <div className="text-2xl font-bold text-orange-900">
              {Math.round(conversionData.overall?.avgConversionTime || 0)} days
            </div>
          </div>
        </div>

        {/* Timeline Chart */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Conversion Timeline
          </h4>
          {conversionData.timeline && conversionData.timeline.length > 0 ? (
            <div className="space-y-3">
              {conversionData.timeline.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded"
                >
                  <div>
                    <span className="font-medium">
                      {item._id.month}/{item._id.year} - {item._id.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">
                      {item.count} leads
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatCurrency(item.totalValue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No timeline data available
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderROIAnalysis = () => {
    const roiData = data.roi;
    if (!roiData) return <LoadingStates.LoadingSpinner />;

    return (
      <div className="space-y-6">
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h4 className="text-lg font-medium text-gray-900">ROI by Source</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Source
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Leads
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Converted
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Conversion Rate
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Revenue
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ROI
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cost per Lead
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {roiData.map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900 capitalize">
                        {item.source?.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {item.totalLeads}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600 font-medium">
                      {item.convertedLeads}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <span
                        className={`font-medium ${
                          item.conversionRate >= 20
                            ? "text-green-600"
                            : item.conversionRate >= 10
                            ? "text-yellow-600"
                            : "text-red-600"
                        }`}
                      >
                        {formatPercentage(item.conversionRate)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatCurrency(item.convertedRevenue)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <span
                        className={`font-medium ${
                          item.roi > 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {formatPercentage(item.roi)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {formatCurrency(item.costPerLead)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderOptimization = () => {
    const optimizationData = data.optimization;
    if (!optimizationData) return <LoadingStates.LoadingSpinner />;

    return (
      <div className="space-y-6">
        {/* Recommendations */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Assignment Recommendations
          </h4>
          {optimizationData.recommendations &&
          optimizationData.recommendations.length > 0 ? (
            <div className="space-y-3">
              {optimizationData.recommendations.map((rec, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg border-l-4 ${
                    rec.priority === "high"
                      ? "bg-red-50 border-red-400"
                      : rec.priority === "medium"
                      ? "bg-yellow-50 border-yellow-400"
                      : "bg-blue-50 border-blue-400"
                  }`}
                >
                  <div className="flex items-start">
                    <div className="flex-1">
                      <h5 className="text-sm font-medium text-gray-900 capitalize">
                        {rec.type.replace("_", " ")}
                      </h5>
                      <p className="text-sm text-gray-600 mt-1">
                        {rec.message}
                      </p>
                      {rec.users && rec.users.length > 0 && (
                        <div className="mt-2">
                          <span className="text-xs text-gray-500">
                            Affected users:{" "}
                          </span>
                          <span className="text-xs font-medium text-gray-700">
                            {rec.users.join(", ")}
                          </span>
                        </div>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        rec.priority === "high"
                          ? "bg-red-100 text-red-800"
                          : rec.priority === "medium"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">
              No recommendations at this time
            </p>
          )}
        </div>

        {/* User Performance */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h4 className="text-lg font-medium text-gray-900">
              Team Performance
            </h4>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Active Leads
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Leads
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Converted
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Conversion Rate
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Workload Score
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {optimizationData.userPerformance?.map((user, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {user.userName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {user.userRole}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {user.activeLeads}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                      {user.totalLeads}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600 font-medium">
                      {user.convertedLeads}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <span
                        className={`font-medium ${
                          user.conversionRate >= 20
                            ? "text-green-600"
                            : user.conversionRate >= 10
                            ? "text-yellow-600"
                            : "text-red-600"
                        }`}
                      >
                        {formatPercentage(user.conversionRate)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <span
                        className={`font-medium ${
                          user.workloadScore >
                          optimizationData.summary?.avgWorkload * 1.5
                            ? "text-red-600"
                            : user.workloadScore <
                              optimizationData.summary?.avgWorkload * 0.5
                            ? "text-blue-600"
                            : "text-gray-900"
                        }`}
                      >
                        {Math.round(user.workloadScore)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderDashboard = () => {
    const dashboardData = data.dashboard;
    if (!dashboardData) return <LoadingStates.LoadingSpinner />;

    return (
      <div className="space-y-6">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-blue-600">Total Leads</div>
            <div className="text-2xl font-bold text-blue-900">
              {dashboardData.totalLeads || 0}
            </div>
            <div className="text-xs text-blue-600 mt-1">
              Active: {dashboardData.activeLeads || 0}
            </div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-green-600">
              Conversion Rate
            </div>
            <div className="text-2xl font-bold text-green-900">
              {formatPercentage(dashboardData.conversionRate)}
            </div>
            <div className="text-xs text-green-600 mt-1">
              {dashboardData.convertedLeads || 0} converted
            </div>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-purple-600">
              Pipeline Value
            </div>
            <div className="text-2xl font-bold text-purple-900">
              {formatCurrency(dashboardData.totalValue)}
            </div>
            <div className="text-xs text-purple-600 mt-1">
              Converted: {formatCurrency(dashboardData.convertedValue)}
            </div>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="text-sm font-medium text-orange-600">
              Follow-up Coverage
            </div>
            <div className="text-2xl font-bold text-orange-900">
              {formatPercentage(dashboardData.followUpCoverage)}
            </div>
            <div className="text-xs text-orange-600 mt-1">
              Overdue: {dashboardData.overdueFollowUps || 0}
            </div>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Lead Status Breakdown
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {dashboardData.newLeads || 0}
              </div>
              <div className="text-sm text-gray-600">New</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {dashboardData.contactedLeads || 0}
              </div>
              <div className="text-sm text-gray-600">Contacted</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {dashboardData.inProgressLeads || 0}
              </div>
              <div className="text-sm text-gray-600">In Progress</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {dashboardData.convertedLeads || 0}
              </div>
              <div className="text-sm text-gray-600">Converted</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {dashboardData.lostLeads || 0}
              </div>
              <div className="text-sm text-gray-600">Lost</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    if (loading) return <LoadingStates.LoadingSpinner />;

    switch (activeTab) {
      case "conversion":
        return renderConversionAnalytics();
      case "roi":
        return renderROIAnalysis();
      case "optimization":
        return renderOptimization();
      case "dashboard":
        return renderDashboard();
      default:
        return <div>Select a tab to view analytics</div>;
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-full max-w-7xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-medium text-gray-900">
              Advanced Lead Analytics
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

          {/* Date Range Filter */}
          <div className="mb-6 bg-gray-50 p-4 rounded-lg">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">
                  From:
                </label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) =>
                    handleDateRangeChange("startDate", e.target.value)
                  }
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">To:</label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) =>
                    handleDateRangeChange("endDate", e.target.value)
                  }
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {(dateRange.startDate || dateRange.endDate) && (
                <StandardButton
                  variant="outline"
                  size="sm"
                  onClick={clearDateRange}
                >
                  Clear
                </StandardButton>
              )}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mb-6">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                {[
                  { key: "dashboard", label: "Dashboard" },
                  { key: "conversion", label: "Conversion Analytics" },
                  { key: "roi", label: "ROI Analysis" },
                  { key: "optimization", label: "Assignment Optimization" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.key
                        ? "border-blue-500 text-blue-600"
                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Content */}
          <div className="mb-6">{renderContent()}</div>

          {/* Actions */}
          <div className="flex justify-end">
            <StandardButton variant="outline" onClick={onClose}>
              Close
            </StandardButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvancedLeadAnalytics;
