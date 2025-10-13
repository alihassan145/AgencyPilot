import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";

const LeavePolicyConfig = () => {
  const { hasPerm } = usePermissions();
  const [policies, setPolicies] = useState({
    annual: { maxDays: 21, carryForward: 5 },
    sick: { maxDays: 10, carryForward: 0 },
    casual: { maxDays: 12, carryForward: 0 },
    maternity: { maxDays: 90, carryForward: 0 },
    paternity: { maxDays: 15, carryForward: 0 },
    emergency: { maxDays: 3, carryForward: 0 },
    other: { maxDays: 5, carryForward: 0 },
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/leaves/policies", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setPolicies(data.data || policies);
      }
    } catch (error) {
      console.error("Error fetching policies:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePolicyChange = (leaveType, field, value) => {
    setPolicies((prev) => ({
      ...prev,
      [leaveType]: {
        ...prev[leaveType],
        [field]: parseInt(value) || 0,
      },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await fetch("/api/leaves/policies", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(policies),
      });

      if (response.ok) {
        setMessage({
          type: "success",
          text: "Leave policies updated successfully!",
        });
      } else {
        const error = await response.json();
        setMessage({
          type: "error",
          text: error.message || "Failed to update policies",
        });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Failed to update policies" });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    }
  };

  const handleReset = () => {
    if (
      confirm("Are you sure you want to reset all policies to default values?")
    ) {
      setPolicies({
        annual: { maxDays: 21, carryForward: 5 },
        sick: { maxDays: 10, carryForward: 0 },
        casual: { maxDays: 12, carryForward: 0 },
        maternity: { maxDays: 90, carryForward: 0 },
        paternity: { maxDays: 15, carryForward: 0 },
        emergency: { maxDays: 3, carryForward: 0 },
        other: { maxDays: 5, carryForward: 0 },
      });
    }
  };

  const leaveTypeLabels = {
    annual: "Annual Leave",
    sick: "Sick Leave",
    casual: "Casual Leave",
    maternity: "Maternity Leave",
    paternity: "Paternity Leave",
    emergency: "Emergency Leave",
    other: "Other Leave",
  };

  if (!hasPerm("leaves-approve")) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500 text-center">
          You don't have permission to configure leave policies.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Leave Policy Configuration
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Configure leave entitlements and carry-forward rules
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleReset}
              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={saving}
            >
              Reset to Defaults
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>

      {/* Message */}
      {message.text && (
        <div
          className={`px-6 py-3 border-b ${
            message.type === "success"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      {/* Policy Configuration */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading policies...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Policy Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Leave Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Max Days per Year
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Carry Forward Days
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Possible
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Object.entries(policies).map(([leaveType, policy]) => (
                    <tr key={leaveType} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div
                            className={`w-3 h-3 rounded-full mr-3 ${
                              leaveType === "sick"
                                ? "bg-red-400"
                                : leaveType === "casual"
                                ? "bg-blue-400"
                                : leaveType === "annual"
                                ? "bg-green-400"
                                : leaveType === "maternity" ||
                                  leaveType === "paternity"
                                ? "bg-purple-400"
                                : leaveType === "emergency"
                                ? "bg-orange-400"
                                : "bg-gray-400"
                            }`}
                          ></div>
                          <span className="text-sm font-medium text-gray-900">
                            {leaveTypeLabels[leaveType]}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="number"
                          min="0"
                          max="365"
                          value={policy.maxDays}
                          onChange={(e) =>
                            handlePolicyChange(
                              leaveType,
                              "maxDays",
                              e.target.value
                            )
                          }
                          className="w-20 px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="number"
                          min="0"
                          max="30"
                          value={policy.carryForward}
                          onChange={(e) =>
                            handlePolicyChange(
                              leaveType,
                              "carryForward",
                              e.target.value
                            )
                          }
                          className="w-20 px-3 py-1 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900">
                          {policy.maxDays + policy.carryForward} days
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Policy Guidelines */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-blue-800 mb-2">
                Policy Guidelines
              </h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>
                  • Max Days per Year: Total leave entitlement for each employee
                  annually
                </li>
                <li>
                  • Carry Forward Days: Maximum unused days that can be carried
                  to next year
                </li>
                <li>
                  • Emergency leave typically doesn't require advance notice
                </li>
                <li>
                  • Maternity/Paternity leave may have different approval
                  workflows
                </li>
                <li>
                  • Changes will apply to new leave calculations immediately
                </li>
              </ul>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700">
                  Total Annual Entitlement
                </h4>
                <p className="text-2xl font-bold text-gray-900">
                  {Object.values(policies).reduce(
                    (sum, policy) => sum + policy.maxDays,
                    0
                  )}{" "}
                  days
                </p>
                <p className="text-xs text-gray-500">
                  Per employee (excluding carry forward)
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700">
                  Max Carry Forward
                </h4>
                <p className="text-2xl font-bold text-gray-900">
                  {Object.values(policies).reduce(
                    (sum, policy) => sum + policy.carryForward,
                    0
                  )}{" "}
                  days
                </p>
                <p className="text-xs text-gray-500">
                  Maximum additional days possible
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700">
                  Most Generous
                </h4>
                <p className="text-lg font-bold text-gray-900">
                  {Object.entries(policies)
                    .reduce(
                      (max, [type, policy]) =>
                        policy.maxDays > max.days
                          ? { type, days: policy.maxDays }
                          : max,
                      { type: "", days: 0 }
                    )
                    .type.charAt(0)
                    .toUpperCase() +
                    Object.entries(policies)
                      .reduce(
                        (max, [type, policy]) =>
                          policy.maxDays > max.days
                            ? { type, days: policy.maxDays }
                            : max,
                        { type: "", days: 0 }
                      )
                      .type.slice(1)}
                </p>
                <p className="text-xs text-gray-500">
                  {
                    Object.entries(policies).reduce(
                      (max, [type, policy]) =>
                        policy.maxDays > max.days
                          ? { type, days: policy.maxDays }
                          : max,
                      { type: "", days: 0 }
                    ).days
                  }{" "}
                  days allocation
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeavePolicyConfig;
