import React, { useState, useEffect } from "react";
import { client } from "../api/client";

export function BulkDepartmentAssignment() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [filters, setFilters] = useState({
    currentDepartment: "",
    role: "",
    search: "",
  });

  useEffect(() => {
    loadUsers();
    loadDepartments();
  }, []);

  const loadUsers = async () => {
    try {
      const response = await client.get("/api/users");
      setUsers(response.data);
    } catch (error) {
      console.error("Failed to load users:", error);
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await client.get("/api/departments");
      setDepartments(response.data);
    } catch (error) {
      console.error("Failed to load departments:", error);
    }
  };

  const handleUserSelection = (userId, checked) => {
    if (checked) {
      setSelectedUsers([...selectedUsers, userId]);
    } else {
      setSelectedUsers(selectedUsers.filter((id) => id !== userId));
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedUsers(filteredUsers.map((user) => user._id));
    } else {
      setSelectedUsers([]);
    }
  };

  const handleBulkDepartmentAssignment = async () => {
    if (selectedUsers.length === 0) {
      alert("Please select users");
      return;
    }

    setLoading(true);
    try {
      const userDepartmentUpdates = selectedUsers.map((userId) => ({
        userId,
        departmentId: selectedDepartment || null,
      }));

      const response = await client.post("/api/users/bulk-departments", {
        userDepartmentUpdates,
      });

      setResults(response.data);
      setSelectedUsers([]);
      setSelectedDepartment("");
      loadUsers(); // Refresh user list
    } catch (error) {
      console.error("Failed to assign departments:", error);
      alert("Failed to assign departments: " + error.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesDepartment =
      !filters.currentDepartment ||
      (filters.currentDepartment === "none"
        ? !user.department
        : user.department && user.department._id === filters.currentDepartment);
    const matchesRole = !filters.role || user.role === filters.role;
    const matchesSearch =
      !filters.search ||
      user.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      user.email.toLowerCase().includes(filters.search.toLowerCase());

    return matchesDepartment && matchesRole && matchesSearch;
  });

  const uniqueRoles = [...new Set(users.map((user) => user.role))];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Bulk Department Assignment
        </h3>
        <p className="text-sm text-gray-600 mb-6">
          Assign multiple users to departments or remove them from departments.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Current Department
            </label>
            <select
              value={filters.currentDepartment}
              onChange={(e) =>
                setFilters({ ...filters, currentDepartment: e.target.value })
              }
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="">All Users</option>
              <option value="none">No Department</option>
              {departments.map((dept) => (
                <option key={dept._id} value={dept._id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Role
            </label>
            <select
              value={filters.role}
              onChange={(e) => setFilters({ ...filters, role: e.target.value })}
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="">All Roles</option>
              {uniqueRoles.map((role) => (
                <option key={role} value={role}>
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Users
            </label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
              placeholder="Search by name or email..."
              className="w-full border border-gray-300 rounded-md px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Bulk Action Controls */}
      <div className="bg-green-50 p-4 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700">
              {selectedUsers.length} users selected
            </span>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2"
            >
              <option value="">Remove from department</option>
              {departments.map((dept) => (
                <option key={dept._id} value={dept._id}>
                  Assign to {dept.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleBulkDepartmentAssignment}
            disabled={loading || selectedUsers.length === 0}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Updating..." : "Update Departments"}
          </button>
        </div>
      </div>

      {/* User List */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={
                selectedUsers.length === filteredUsers.length &&
                filteredUsers.length > 0
              }
              onChange={(e) => handleSelectAll(e.target.checked)}
              className="mr-3"
            />
            <span className="text-sm font-medium text-gray-700">
              Select All ({filteredUsers.length} users)
            </span>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {filteredUsers.map((user) => (
            <div
              key={user._id}
              className="px-4 py-3 border-b border-gray-100 hover:bg-gray-50"
            >
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={selectedUsers.includes(user._id)}
                  onChange={(e) =>
                    handleUserSelection(user._id, e.target.checked)
                  }
                  className="mr-3"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {user.name}
                      </p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.role === "admin"
                            ? "bg-red-100 text-red-800"
                            : user.role === "manager"
                            ? "bg-blue-100 text-blue-800"
                            : user.role === "employee"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {user.role}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        {user.department
                          ? user.department.name
                          : "No Department"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="text-lg font-medium text-gray-900 mb-4">
            Assignment Results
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

          {results.errors && results.errors.length > 0 && (
            <div className="mt-4">
              <h5 className="font-medium text-red-800 mb-2">Errors:</h5>
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                {results.errors.map((error, index) => (
                  <div key={index} className="text-sm text-red-700">
                    User {error.userId}: {error.error}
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
