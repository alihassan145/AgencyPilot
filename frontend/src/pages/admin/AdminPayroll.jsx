import React, { useState } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import PayrollDashboard from "../../components/PayrollDashboard";
import PayrollAnalytics from "../../components/PayrollAnalytics";
import PayrollBreakdown from "../../components/PayrollBreakdown";

export default function AdminPayroll() {
  const { hasPerm } = usePermissions();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedRecordId, setSelectedRecordId] = useState(null);

  const canViewPayroll =
    hasPerm("payroll-view-all") ||
    hasPerm("payroll-view-team") ||
    hasPerm("payroll-view-self");
  const canEditPayroll = hasPerm("payroll-edit") || hasPerm("payroll-add");
  const isEmployee =
    hasPerm("payroll-view-self") &&
    !hasPerm("payroll-view-team") &&
    !hasPerm("payroll-view-all");

  if (!canViewPayroll) {
    return (
      <div className="max-w-7xl mx-auto p-8 lg:px-8">
        <div className="space-y-6 sm:space-y-8">
          <div className="bg-white border rounded-xl p-6 text-center">
            <div className="text-5xl mb-2">🔒</div>
            <div className="text-lg font-semibold">
              You do not have access to the Payroll section.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "analytics", label: "Analytics", icon: "📈" },
  ];

  // For employees, show only personal payroll dashboard
  if (isEmployee) {
    return (
      <div className="max-w-7xl mx-auto p-8 lg:px-8">
        <PayrollDashboard />
        {selectedRecordId && (
          <PayrollBreakdown
            recordId={selectedRecordId}
            onClose={() => setSelectedRecordId(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-8 lg:px-8">
      <div className="space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Payroll Management
            </h1>
            <p className="text-gray-600 mt-1">
              {canEditPayroll
                ? "Manage payroll configurations and view team reports"
                : "View payroll information and analytics"}
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === "dashboard" && <PayrollDashboard />}
          {activeTab === "analytics" && <PayrollAnalytics />}
        </div>

        {/* Payroll Breakdown Modal */}
        {selectedRecordId && (
          <PayrollBreakdown
            recordId={selectedRecordId}
            onClose={() => setSelectedRecordId(null)}
          />
        )}
      </div>
    </div>
  );
}
