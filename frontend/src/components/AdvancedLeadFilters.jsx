import React, { useState, useEffect } from "react";
import { StandardButton } from "./StandardButton";
import { apiClient } from "../api/client";

const AdvancedLeadFilters = ({
  filters,
  onFiltersChange,
  onApplyFilters,
  onClearFilters,
}) => {
  const [users, setUsers] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);

  // Fetch users for assignment filter
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await apiClient.get("/users");
        const payload = Array.isArray(response.data?.data)
          ? response.data.data
          : Array.isArray(response.data)
          ? response.data
          : [];
        setUsers(
          payload.filter(
            (user) =>
              ["admin", "manager", "employee"].includes(user.role) &&
              user.isActive
          )
        );
      } catch (err) {
        console.error("Failed to fetch users:", err);
      }
    };

    fetchUsers();
  }, []);

  // Update local filters when props change
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const handleFilterChange = (name, value) => {
    const newFilters = {
      ...localFilters,
      [name]: value,
    };
    setLocalFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleMultiSelectChange = (name, value, checked) => {
    const currentValues = localFilters[name] || [];
    let newValues;

    if (checked) {
      newValues = [...currentValues, value];
    } else {
      newValues = currentValues.filter((v) => v !== value);
    }

    handleFilterChange(name, newValues);
  };

  const handleApplyFilters = () => {
    onApplyFilters(localFilters);
  };

  const handleClearFilters = () => {
    const clearedFilters = {
      search: "",
      status: [],
      source: [],
      priority: [],
      assignedTo: [],
      estimatedValueMin: "",
      estimatedValueMax: "",
      createdDateFrom: "",
      createdDateTo: "",
      followUpDateFrom: "",
      followUpDateTo: "",
      hasFollowUpDate: undefined,
      convertedDateFrom: "",
      convertedDateTo: "",
    };
    setLocalFilters(clearedFilters);
    onClearFilters();
  };

  const statusOptions = [
    { value: "new", label: "New" },
    { value: "contacted", label: "Contacted" },
    { value: "inprogress", label: "In Progress" },
    { value: "converted", label: "Converted" },
    { value: "lost", label: "Lost" },
  ];

  const sourceOptions = [
    { value: "website", label: "Website" },
    { value: "referral", label: "Referral" },
    { value: "social_media", label: "Social Media" },
    { value: "cold_call", label: "Cold Call" },
    { value: "email_campaign", label: "Email Campaign" },
    { value: "other", label: "Other" },
  ];

  const priorityOptions = [
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
  ];

  const hasActiveFilters = Object.values(localFilters).some((value) => {
    if (Array.isArray(value)) return value.length > 0;
    return value !== "" && value !== undefined;
  });

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="flex flex-wrap items-center gap-4 mb-4">
        {/* Search */}
        <div className="flex-1 min-w-64">
          <input
            type="text"
            placeholder="Search leads..."
            value={localFilters.search || ""}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Quick Status Filters */}
        <div className="flex space-x-2">
          {statusOptions.slice(0, 3).map((option) => (
            <label key={option.value} className="flex items-center">
              <input
                type="checkbox"
                checked={(localFilters.status || []).includes(option.value)}
                onChange={(e) =>
                  handleMultiSelectChange(
                    "status",
                    option.value,
                    e.target.checked
                  )
                }
                className="mr-1"
              />
              <span className="text-sm">{option.label}</span>
            </label>
          ))}
        </div>

        {/* Advanced Filters Toggle */}
        <StandardButton
          variant="outline"
          size="sm"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          {showAdvanced ? "Hide" : "More"} Filters
        </StandardButton>

        {/* Apply/Clear Actions */}
        <div className="flex space-x-2">
          <StandardButton size="sm" onClick={handleApplyFilters}>
            Apply Filters
          </StandardButton>
          {hasActiveFilters && (
            <StandardButton
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
            >
              Clear All
            </StandardButton>
          )}
        </div>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="border-t border-gray-200 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <div className="space-y-1">
                {statusOptions.map((option) => (
                  <label key={option.value} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={(localFilters.status || []).includes(
                        option.value
                      )}
                      onChange={(e) =>
                        handleMultiSelectChange(
                          "status",
                          option.value,
                          e.target.checked
                        )
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Source Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Source
              </label>
              <div className="space-y-1">
                {sourceOptions.map((option) => (
                  <label key={option.value} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={(localFilters.source || []).includes(
                        option.value
                      )}
                      onChange={(e) =>
                        handleMultiSelectChange(
                          "source",
                          option.value,
                          e.target.checked
                        )
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Priority Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <div className="space-y-1">
                {priorityOptions.map((option) => (
                  <label key={option.value} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={(localFilters.priority || []).includes(
                        option.value
                      )}
                      onChange={(e) =>
                        handleMultiSelectChange(
                          "priority",
                          option.value,
                          e.target.checked
                        )
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">{option.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Assigned To Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Assigned To
              </label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {users.map((user) => (
                  <label key={user._id} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={(localFilters.assignedTo || []).includes(
                        user._id
                      )}
                      onChange={(e) =>
                        handleMultiSelectChange(
                          "assignedTo",
                          user._id,
                          e.target.checked
                        )
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">{user.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Estimated Value Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estimated Value Range
              </label>
              <div className="space-y-2">
                <input
                  type="number"
                  placeholder="Min value"
                  value={localFilters.estimatedValueMin || ""}
                  onChange={(e) =>
                    handleFilterChange("estimatedValueMin", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  placeholder="Max value"
                  value={localFilters.estimatedValueMax || ""}
                  onChange={(e) =>
                    handleFilterChange("estimatedValueMax", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Created Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Created Date Range
              </label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={localFilters.createdDateFrom || ""}
                  onChange={(e) =>
                    handleFilterChange("createdDateFrom", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  value={localFilters.createdDateTo || ""}
                  onChange={(e) =>
                    handleFilterChange("createdDateTo", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Follow-up Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Follow-up Date Range
              </label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={localFilters.followUpDateFrom || ""}
                  onChange={(e) =>
                    handleFilterChange("followUpDateFrom", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  value={localFilters.followUpDateTo || ""}
                  onChange={(e) =>
                    handleFilterChange("followUpDateTo", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={localFilters.hasFollowUpDate === true}
                    onChange={(e) =>
                      handleFilterChange(
                        "hasFollowUpDate",
                        e.target.checked ? true : undefined
                      )
                    }
                    className="mr-2"
                  />
                  <span className="text-sm">Has follow-up date</span>
                </label>
              </div>
            </div>

            {/* Converted Date Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Converted Date Range
              </label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={localFilters.convertedDateFrom || ""}
                  onChange={(e) =>
                    handleFilterChange("convertedDateFrom", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  value={localFilters.convertedDateTo || ""}
                  onChange={(e) =>
                    handleFilterChange("convertedDateTo", e.target.value)
                  }
                  className="w-full px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-gray-700">
              Active filters:
            </span>

            {localFilters.search && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Search: "{localFilters.search}"
                <button
                  onClick={() => handleFilterChange("search", "")}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  ×
                </button>
              </span>
            )}

            {(localFilters.status || []).map((status) => (
              <span
                key={status}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
              >
                Status:{" "}
                {statusOptions.find((opt) => opt.value === status)?.label}
                <button
                  onClick={() =>
                    handleMultiSelectChange("status", status, false)
                  }
                  className="ml-1 text-green-600 hover:text-green-800"
                >
                  ×
                </button>
              </span>
            ))}

            {(localFilters.source || []).map((source) => (
              <span
                key={source}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
              >
                Source:{" "}
                {sourceOptions.find((opt) => opt.value === source)?.label}
                <button
                  onClick={() =>
                    handleMultiSelectChange("source", source, false)
                  }
                  className="ml-1 text-purple-600 hover:text-purple-800"
                >
                  ×
                </button>
              </span>
            ))}

            {(localFilters.assignedTo || []).map((userId) => (
              <span
                key={userId}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800"
              >
                Assigned: {users.find((user) => user._id === userId)?.name}
                <button
                  onClick={() =>
                    handleMultiSelectChange("assignedTo", userId, false)
                  }
                  className="ml-1 text-orange-600 hover:text-orange-800"
                >
                  ×
                </button>
              </span>
            ))}

            {(localFilters.estimatedValueMin ||
              localFilters.estimatedValueMax) && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                Value: ${localFilters.estimatedValueMin || "0"} - $
                {localFilters.estimatedValueMax || "∞"}
                <button
                  onClick={() => {
                    handleFilterChange("estimatedValueMin", "");
                    handleFilterChange("estimatedValueMax", "");
                  }}
                  className="ml-1 text-yellow-600 hover:text-yellow-800"
                >
                  ×
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedLeadFilters;
