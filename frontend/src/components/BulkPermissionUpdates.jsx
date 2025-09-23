import React, { useState, useEffect } from "react";
import { client } from "../api/client";

export function BulkPermissionUpdates() {
  const [roles, setRoles] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [permissionUpdates, setPermissionUpdates] = useState({});
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [availablePermissions, setAvailablePermissions] = useState([]);

  useEffect(() => {
    loadRoles();
    loadAvailablePermissions();
  }, []);

  const loadRoles = async () => {
    try {
      const response = await client.get("/api/roles");
      setRoles(response.data);
    } catch (error) {
      console.error("Failed to load roles:", error);
    }
  };

  const loadAvailablePermissions = async () => {
    try {
      // Get permissions from the first admin role to see all available permissions
      const response = await client.get("/api/roles/admin/permissions");
      const permissions = Object.keys(response.data.permissions);
      setAvailablePermissions(permissions);
    } catch (error) {
      console.error("Failed to load permissions:", error);
    }
  };

  const handleRoleSelection = (roleName, checked) => {
    if (checked) {
      setSelectedRoles([...selectedRoles, roleName]);
    } else {
      setSelectedRoles(selectedRoles.filter((name) => name !== roleName));
      // Remove permission updates for unselected role
      const newUpdates = { ...permissionUpdates };
      delete newUpdates[roleName];
      setPermissionUpdates(newUpdates);
    }
  };

  const handlePermissionChange = (roleName, permission, value) => {
    setPermissionUpdates((prev) => ({
      ...prev,
      [roleName]: {
        ...prev[roleName],
        [permission]: value,
      },
    }));
  };

  const handleBulkPermissionUpdate = async () => {
    if (
      selectedRoles.length === 0 ||
      Object.keys(permissionUpdates).length === 0
    ) {
      alert("Please select roles and make permission changes");
      return;
    }

    setLoading(true);
    try {
      const rolePermissionUpdates = selectedRoles
        .filter((roleName) => permissionUpdates[roleName])
        .map((roleName) => ({
          roleName,
          permissions: permissionUpdates[roleName],
        }));

      const response = await client.post("/api/roles/bulk-permissions", {
        rolePermissionUpdates,
      });

      setResults(response.data);
      setSelectedRoles([]);
      setPermissionUpdates({});
      loadRoles(); // Refresh roles
    } catch (error) {
      console.error("Failed to update permissions:", error);
      alert("Failed to update permissions: " + error.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const getPermissionsByModule = () => {
    const modules = {};
    availablePermissions.forEach((permission) => {
      const parts = permission.split("-");
      const module = parts[0];
      if (!modules[module]) {
        modules[module] = [];
      }
      modules[module].push(permission);
    });
    return modules;
  };

  const permissionModules = getPermissionsByModule();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Bulk Permission Updates
        </h3>
        <p className="text-sm text-gray-600 mb-6">
          Update permissions for multiple roles simultaneously.
        </p>
      </div>

      {/* Role Selection */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <h4 className="font-medium text-gray-900 mb-3">
          Select Roles to Update
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {roles.map((role) => (
            <label key={role.name} className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={selectedRoles.includes(role.name)}
                onChange={(e) =>
                  handleRoleSelection(role.name, e.target.checked)
                }
                className="rounded"
              />
              <span className="text-sm font-medium">{role.displayName}</span>
              <span
                className={`px-2 py-1 text-xs rounded-full ${
                  role.isCustom
                    ? "bg-purple-100 text-purple-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {role.isCustom ? "Custom" : "System"}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Permission Updates */}
      {selectedRoles.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
            <h4 className="font-medium text-gray-900">
              Permission Updates for Selected Roles
            </h4>
            <p className="text-sm text-gray-600 mt-1">
              Changes will be applied to: {selectedRoles.join(", ")}
            </p>
          </div>

          <div className="p-4 space-y-6">
            {Object.entries(permissionModules).map(([module, permissions]) => (
              <div
                key={module}
                className="border border-gray-200 rounded-lg p-4"
              >
                <h5 className="font-medium text-gray-900 mb-3 capitalize">
                  {module} Permissions
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {permissions.map((permission) => (
                    <div key={permission} className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">
                        {permission
                          .replace(/-/g, " ")
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </label>
                      {selectedRoles.map((roleName) => (
                        <div
                          key={`${roleName}-${permission}`}
                          className="flex items-center space-x-2"
                        >
                          <span className="text-xs text-gray-500 w-16 truncate">
                            {roleName}:
                          </span>
                          <select
                            value={
                              permissionUpdates[roleName]?.[permission] ?? ""
                            }
                            onChange={(e) =>
                              handlePermissionChange(
                                roleName,
                                permission,
                                e.target.value === ""
                                  ? undefined
                                  : e.target.value === "true"
                              )
                            }
                            className="text-xs border border-gray-300 rounded px-2 py-1"
                          >
                            <option value="">No Change</option>
                            <option value="true">Grant</option>
                            <option value="false">Deny</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Button */}
      {selectedRoles.length > 0 && (
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-700">
                Ready to update permissions for {selectedRoles.length} roles
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Total changes:{" "}
                {Object.values(permissionUpdates).reduce(
                  (total, rolePerms) =>
                    total + Object.keys(rolePerms || {}).length,
                  0
                )}
              </p>
            </div>
            <button
              onClick={handleBulkPermissionUpdate}
              disabled={
                loading ||
                selectedRoles.length === 0 ||
                Object.keys(permissionUpdates).length === 0
              }
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Updating..." : "Update Permissions"}
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Update Results
          </h4>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {results.successful}
              </div>
              <div className="text-sm text-gray-500">Successful</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {results.failed}
              </div>
              <div className="text-sm text-gray-500">Failed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">
                {results.successful + results.failed}
              </div>
              <div className="text-sm text-gray-500">Total</div>
            </div>
          </div>

          {results.results && results.results.length > 0 && (
            <div className="mt-4">
              <h5 className="font-medium text-green-800 mb-2">
                Successful Updates:
              </h5>
              <div className="bg-green-50 border border-green-200 rounded-md p-3">
                {results.results.map((result, index) => (
                  <div key={index} className="text-sm text-green-700">
                    {result.roleName}: {result.updatedPermissions} permissions
                    updated
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.errors && results.errors.length > 0 && (
            <div className="mt-4">
              <h5 className="font-medium text-red-800 mb-2">Errors:</h5>
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                {results.errors.map((error, index) => (
                  <div key={index} className="text-sm text-red-700">
                    {error.roleName}: {error.error}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
