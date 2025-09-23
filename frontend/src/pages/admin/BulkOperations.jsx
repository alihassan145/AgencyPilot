import React, { useState, useEffect } from "react";
import { usePermissions } from "../../hooks/usePermissions";
import AccessDenied from "../../components/AccessDenied";
import { BulkUserRoleAssignment } from "../../components/BulkUserRoleAssignment";
import { BulkDepartmentAssignment } from "../../components/BulkDepartmentAssignment";
import { BulkPermissionUpdates } from "../../components/BulkPermissionUpdates";
import { UserImportExport } from "../../components/UserImportExport";
import { RoleTemplateManager } from "../../components/RoleTemplateManager";

export function BulkOperations() {
  const { hasPerm } = usePermissions();
  const [activeTab, setActiveTab] = useState("users");

  if (!hasPerm("admin-all")) {
    return <AccessDenied />;
  }

  const tabs = [
    { id: "users", label: "User Management", icon: "👥" },
    { id: "roles", label: "Role Management", icon: "🔐" },
    { id: "departments", label: "Department Management", icon: "🏢" },
    { id: "import-export", label: "Import/Export", icon: "📊" },
    { id: "templates", label: "Role Templates", icon: "📋" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Bulk Operations</h1>
          <p className="mt-2 text-gray-600">
            Manage users, roles, and permissions in bulk for efficient
            administration.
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
            {activeTab === "users" && (
              <div className="space-y-6">
                <BulkUserRoleAssignment />
              </div>
            )}

            {activeTab === "roles" && (
              <div className="space-y-6">
                <BulkPermissionUpdates />
              </div>
            )}

            {activeTab === "departments" && (
              <div className="space-y-6">
                <BulkDepartmentAssignment />
              </div>
            )}

            {activeTab === "import-export" && (
              <div className="space-y-6">
                <UserImportExport />
              </div>
            )}

            {activeTab === "templates" && (
              <div className="space-y-6">
                <RoleTemplateManager />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
