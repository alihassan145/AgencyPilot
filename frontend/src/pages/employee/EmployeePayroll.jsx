import React, { useState } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import PayrollDashboard from "../../components/PayrollDashboard";
import PayrollAnalytics from "../../components/PayrollAnalytics";
import PayrollInsights from "../../components/PayrollInsights";

export default function EmployeePayroll() {
  const { hasPerm } = usePermissions();
  const [activeTab, setActiveTab] = useState("dashboard");

  const canViewPayroll = hasPerm("payroll-view-self");

  if (!canViewPayroll) {
    return (
      <div className="max-w-7xl mx-auto p-8 lg:px-8">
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

  return (
    <div className="max-w-7xl mx-auto p-8 lg:px-8">
      {/* Tab Navigation */}
      <div className="mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "dashboard"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              My Payroll
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "analytics"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Analytics & Trends
            </button>
            <button
              onClick={() => setActiveTab("insights")}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === "insights"
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Insights & Tips
            </button>
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "dashboard" && <PayrollDashboard />}
      {activeTab === "analytics" && <PayrollAnalytics />}
      {activeTab === "insights" && <PayrollInsights />}
    </div>
  );
}
