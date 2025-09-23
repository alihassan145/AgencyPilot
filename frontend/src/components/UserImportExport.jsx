import React, { useState, useEffect } from "react";
import { client } from "../api/client";

export function UserImportExport() {
  const [importData, setImportData] = useState("");
  const [importResults, setImportResults] = useState(null);
  const [exportFilters, setExportFilters] = useState({
    format: "json",
    includeInactive: false,
    roles: [],
  });
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      const response = await client.get("/api/roles");
      setRoles(response.data);
    } catch (error) {
      console.error("Failed to load roles:", error);
    }
  };

  const handleImport = async () => {
    if (!importData.trim()) {
      alert("Please provide import data");
      return;
    }

    setLoading(true);
    try {
      let users;
      try {
        users = JSON.parse(importData);
      } catch (error) {
        // Try to parse as CSV
        users = parseCSV(importData);
      }

      if (!Array.isArray(users)) {
        throw new Error("Import data must be an array of users");
      }

      const response = await client.post("/api/users/import", {
        users,
        options: {
          skipDuplicates: true,
          updateExisting: false,
        },
      });

      setImportResults(response.data);
      setImportData("");
    } catch (error) {
      console.error("Failed to import users:", error);
      alert(
        "Failed to import users: " +
          (error.response?.data?.message || error.message)
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        format: exportFilters.format,
        includeInactive: exportFilters.includeInactive,
      });

      if (exportFilters.roles.length > 0) {
        exportFilters.roles.forEach((role) => params.append("roles", role));
      }

      const response = await client.get(`/api/users/export?${params}`, {
        responseType: exportFilters.format === "csv" ? "blob" : "json",
      });

      if (exportFilters.format === "csv") {
        // Download CSV file
        const blob = new Blob([response.data], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `users-export-${
          new Date().toISOString().split("T")[0]
        }.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        // Download JSON file
        const blob = new Blob([JSON.stringify(response.data, null, 2)], {
          type: "application/json",
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `users-export-${
          new Date().toISOString().split("T")[0]
        }.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Failed to export users:", error);
      alert("Failed to export users: " + error.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const parseCSV = (csvText) => {
    const lines = csvText.trim().split("\n");
    if (lines.length < 2)
      throw new Error("CSV must have header and at least one data row");

    const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));
    const users = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",").map((v) => v.trim().replace(/"/g, ""));
      const user = {};

      headers.forEach((header, index) => {
        const key = header.toLowerCase().replace(/\s+/g, "");
        user[key] = values[index] || "";
      });

      // Map common CSV headers to expected fields
      if (user.name && user.email) {
        users.push({
          name: user.name,
          email: user.email,
          role: user.role || "employee",
          department: user.department || null,
        });
      }
    }

    return users;
  };

  const handleRoleFilterChange = (role, checked) => {
    if (checked) {
      setExportFilters((prev) => ({
        ...prev,
        roles: [...prev.roles, role],
      }));
    } else {
      setExportFilters((prev) => ({
        ...prev,
        roles: prev.roles.filter((r) => r !== role),
      }));
    }
  };

  const sampleImportData = [
    {
      name: "John Doe",
      email: "john.doe@example.com",
      role: "employee",
      department: "Development",
    },
    {
      name: "Jane Smith",
      email: "jane.smith@example.com",
      role: "manager",
      department: "Marketing",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Import Section */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Import Users</h3>
        <p className="text-sm text-gray-600 mb-4">
          Import users from JSON or CSV format. Existing users will be skipped
          by default.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Import Data (JSON or CSV)
            </label>
            <textarea
              value={importData}
              onChange={(e) => setImportData(e.target.value)}
              placeholder={`JSON format:\n${JSON.stringify(
                sampleImportData,
                null,
                2
              )}\n\nCSV format:\nName,Email,Role,Department\nJohn Doe,john.doe@example.com,employee,Development\nJane Smith,jane.smith@example.com,manager,Marketing`}
              className="w-full h-64 border border-gray-300 rounded-md px-3 py-2 font-mono text-sm"
            />
          </div>

          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-500">
              Supported formats: JSON array or CSV with headers (Name, Email,
              Role, Department)
            </div>
            <button
              onClick={handleImport}
              disabled={loading || !importData.trim()}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Importing..." : "Import Users"}
            </button>
          </div>
        </div>

        {/* Import Results */}
        {importResults && (
          <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-3">Import Results</h4>
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {importResults.total}
                </div>
                <div className="text-sm text-gray-500">Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {importResults.successful}
                </div>
                <div className="text-sm text-gray-500">Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {importResults.skipped}
                </div>
                <div className="text-sm text-gray-500">Skipped</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {importResults.failed}
                </div>
                <div className="text-sm text-gray-500">Failed</div>
              </div>
            </div>

            {importResults.errors && importResults.errors.length > 0 && (
              <div className="mt-4">
                <h5 className="font-medium text-red-800 mb-2">Errors:</h5>
                <div className="bg-red-50 border border-red-200 rounded-md p-3 max-h-32 overflow-y-auto">
                  {importResults.errors.map((error, index) => (
                    <div key={index} className="text-sm text-red-700">
                      {error.email}: {error.error}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export Section */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Export Users</h3>
        <p className="text-sm text-gray-600 mb-4">
          Export user data in JSON or CSV format with optional filtering.
        </p>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Export Format
              </label>
              <select
                value={exportFilters.format}
                onChange={(e) =>
                  setExportFilters((prev) => ({
                    ...prev,
                    format: e.target.value,
                  }))
                }
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="json">JSON</option>
                <option value="csv">CSV</option>
              </select>
            </div>

            <div>
              <label className="flex items-center space-x-2 mt-6">
                <input
                  type="checkbox"
                  checked={exportFilters.includeInactive}
                  onChange={(e) =>
                    setExportFilters((prev) => ({
                      ...prev,
                      includeInactive: e.target.checked,
                    }))
                  }
                  className="rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Include inactive users
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Roles (optional)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {roles.map((role) => (
                <label key={role.name} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={exportFilters.roles.includes(role.name)}
                    onChange={(e) =>
                      handleRoleFilterChange(role.name, e.target.checked)
                    }
                    className="rounded"
                  />
                  <span className="text-sm">{role.displayName}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleExport}
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading
                ? "Exporting..."
                : `Export as ${exportFilters.format.toUpperCase()}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
