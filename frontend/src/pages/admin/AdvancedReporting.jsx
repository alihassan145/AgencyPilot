import React, { useState } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import AccessDenied from "../../components/AccessDenied";
import { AdvancedUserFilter } from "../../components/AdvancedUserFilter";
import { RoleAnalyticsDashboard } from "../../components/RoleAnalyticsDashboard";

export function AdvancedReporting() {
  const { hasPerm } = usePermissions();
  const [activeTab, setActiveTab] = useState("user-filtering");

  if (!hasPerm("admin-all")) {
    return <AccessDenied />;
  }

  const tabs = [
    { id: "user-filtering", label: "User Filtering", icon: "🔍" },
    { id: "role-analytics", label: "Role Analytics", icon: "📊" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Advanced Reporting
          </h1>
          <p className="mt-2 text-gray-600">
            Advanced filtering, analytics, and reporting capabilities for
            comprehensive system insights.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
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

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === "user-filtering" && <AdvancedUserFilter />}
            {activeTab === "role-analytics" && <RoleAnalyticsDashboard />}
          </div>
        </div>
      </div>
    </div>
  );
}
