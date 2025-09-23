import React, { useState, useEffect } from "react";
import { client } from "../api/client";

export function RoleAnalyticsDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [compliance, setCompliance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("analytics");
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, suggestionsRes, complianceRes] = await Promise.all([
        client.get("/api/roles/analytics", { params: dateRange }),
        client.get("/api/roles/optimization"),
        client.get("/api/roles/compliance"),
      ]);

      setAnalytics(analyticsRes.data);
      setSuggestions(suggestionsRes.data);
      setCompliance(complianceRes.data);
    } catch (error) {
      console.error("Failed to load analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (field, value) => {
    setDateRange((prev) => ({ ...prev, [field]: value }));
  };

  const applyDateFilter = () => {
    loadData();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const tabs = [
    { id: "analytics", label: "Analytics", icon: "📊" },
    { id: "suggestions", label: "Optimization", icon: "💡" },
    { id: "compliance", label: "Compliance", icon: "✅" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium text-gray-900">
            Role Analytics & Reporting
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Comprehensive insights into role usage, optimization opportunities,
            and compliance.
          </p>
        </div>

        {/* Date Range Filter */}
        <div className="flex items-center space-x-2">
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => handleDateRangeChange("startDate", e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => handleDateRangeChange("endDate", e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          />
          <button
            onClick={applyDateFilter}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm hover:bg-blue-700"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Analytics Tab */}
      {activeTab === "analytics" && analytics && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-600">
                {analytics.totalRoles}
              </div>
              <div className="text-sm text-gray-500">Total Roles</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-600">
                {analytics.totalUsers}
              </div>
              <div className="text-sm text-gray-500">Total Users</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-purple-600">
                {analytics.totalPermissions}
              </div>
              <div className="text-sm text-gray-500">Total Permissions</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-orange-600">
                {analytics.roleCreationTrends?.length || 0}
              </div>
              <div className="text-sm text-gray-500">Custom Roles Created</div>
            </div>
          </div>

          {/* Role Distribution */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">
              Role Distribution
            </h4>
            <div className="space-y-3">
              {analytics.roleDistribution?.map((role) => (
                <div
                  key={role._id}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center">
                    <div className="w-4 h-4 bg-blue-500 rounded mr-3"></div>
                    <span className="font-medium capitalize">{role._id}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-500">
                      {role.count} users
                    </span>
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full"
                        style={{
                          width: `${
                            (role.count / analytics.totalUsers) * 100
                          }%`,
                        }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">
                      {Math.round((role.count / analytics.totalUsers) * 100)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Department-Role Distribution */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">
              Department-Role Distribution
            </h4>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Department
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Count
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {analytics.departmentRoleDistribution?.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {item._id.department}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span className="capitalize">{item._id.role}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Permission Coverage */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">
              Permission Coverage Analysis
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(analytics.permissionCoverage || {})
                .slice(0, 12)
                .map(([permission, data]) => (
                  <div
                    key={permission}
                    className="border border-gray-200 rounded-lg p-4"
                  >
                    <div className="font-medium text-sm text-gray-900 mb-2">
                      {permission
                        .replace(/-/g, " ")
                        .replace(/\b\w/g, (l) => l.toUpperCase())}
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      {data.coverageCount} roles (
                      {Math.round(data.coveragePercentage)}% coverage)
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full"
                        style={{ width: `${data.coveragePercentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Optimization Tab */}
      {activeTab === "suggestions" && suggestions && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-red-600">
                {suggestions.severityBreakdown?.high || 0}
              </div>
              <div className="text-sm text-gray-500">High Priority</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-yellow-600">
                {suggestions.severityBreakdown?.medium || 0}
              </div>
              <div className="text-sm text-gray-500">Medium Priority</div>
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-600">
                {suggestions.severityBreakdown?.low || 0}
              </div>
              <div className="text-sm text-gray-500">Low Priority</div>
            </div>
          </div>

          {/* Suggestions List */}
          <div className="bg-white border border-gray-200 rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h4 className="text-lg font-medium text-gray-900">
                Optimization Suggestions ({suggestions.totalSuggestions})
              </h4>
            </div>
            <div className="divide-y divide-gray-200">
              {suggestions.suggestions?.map((suggestion, index) => (
                <div key={index} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-2">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mr-3 ${
                            suggestion.severity === "high"
                              ? "bg-red-100 text-red-800"
                              : suggestion.severity === "medium"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {suggestion.severity.toUpperCase()}
                        </span>
                        <h5 className="text-lg font-medium text-gray-900">
                          {suggestion.title}
                        </h5>
                      </div>
                      <p className="text-gray-600 mb-2">
                        {suggestion.description}
                      </p>
                      <p className="text-sm text-blue-600 font-medium">
                        💡 {suggestion.recommendation}
                      </p>

                      {/* Additional Details */}
                      {suggestion.userCount && (
                        <div className="mt-2 text-sm text-gray-500">
                          Affects {suggestion.userCount} users
                        </div>
                      )}
                      {suggestion.similarity && (
                        <div className="mt-2 text-sm text-gray-500">
                          {suggestion.similarity}% similarity
                        </div>
                      )}
                    </div>
                    <div className="ml-4">
                      <span
                        className={`w-3 h-3 rounded-full inline-block ${
                          suggestion.severity === "high"
                            ? "bg-red-500"
                            : suggestion.severity === "medium"
                            ? "bg-yellow-500"
                            : "bg-green-500"
                        }`}
                      ></span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Compliance Tab */}
      {activeTab === "compliance" && compliance && (
        <div className="space-y-6">
          {/* Overall Score */}
          <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
            <div className="text-4xl font-bold text-blue-600 mb-2">
              {Math.round(compliance.overallScore)}%
            </div>
            <div className="text-lg text-gray-900 mb-2">
              Overall Compliance Score
            </div>
            <div className="text-sm text-gray-500">
              {compliance.passedChecks} of {compliance.totalChecks} checks
              passed
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 mt-4">
              <div
                className="bg-blue-500 h-3 rounded-full"
                style={{ width: `${compliance.overallScore}%` }}
              ></div>
            </div>
          </div>

          {/* Compliance Categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Role Compliance */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Role Compliance
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Roles</span>
                  <span className="font-medium">
                    {compliance.roleCompliance?.totalRoles}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Custom Roles</span>
                  <span className="font-medium">
                    {compliance.roleCompliance?.customRoles}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Active Roles</span>
                  <span className="font-medium">
                    {compliance.roleCompliance?.activeRoles}
                  </span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {compliance.roleCompliance?.checks?.map((check, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm text-gray-600">{check.name}</span>
                    <span
                      className={`text-sm font-medium ${
                        check.passed ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {check.passed ? "✅" : "❌"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Permission Compliance */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Permission Compliance
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">
                    Total Permissions
                  </span>
                  <span className="font-medium">
                    {compliance.permissionCompliance?.totalPermissions}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Admin Users</span>
                  <span className="font-medium">
                    {compliance.permissionCompliance?.adminUsers}
                  </span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {compliance.permissionCompliance?.checks?.map(
                  (check, index) => (
                    <div key={index} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">
                          {check.name}
                        </span>
                        <span
                          className={`text-sm font-medium ${
                            check.passed ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {check.passed ? "✅" : "❌"}
                        </span>
                      </div>
                      {check.details && (
                        <div className="text-xs text-gray-500 ml-4">
                          {check.details}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* User Compliance */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                User Compliance
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Users</span>
                  <span className="font-medium">
                    {compliance.userCompliance?.totalUsers}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">
                    Department Coverage
                  </span>
                  <span className="font-medium">
                    {Math.round(
                      compliance.userCompliance?.departmentCoverage || 0
                    )}
                    %
                  </span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {compliance.userCompliance?.checks?.map((check, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm text-gray-600">{check.name}</span>
                    <span
                      className={`text-sm font-medium ${
                        check.passed ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {check.passed ? "✅" : "❌"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Audit Compliance */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">
                Audit Compliance
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">
                    Recent Audit Logs
                  </span>
                  <span className="font-medium">
                    {compliance.auditCompliance?.recentAuditLogs}
                  </span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {compliance.auditCompliance?.checks?.map((check, index) => (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">
                        {check.name}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          check.passed ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {check.passed ? "✅" : "❌"}
                      </span>
                    </div>
                    {check.details && (
                      <div className="text-xs text-gray-500 ml-4">
                        {check.details}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
