import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";

const LeaveComplianceReport = ({
  employeeId = null,
  showAllEmployees = false,
}) => {
  const { hasPerm } = usePermissions();
  const [complianceData, setComplianceData] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(employeeId || "me");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (showAllEmployees && hasPerm("leaves-view-all")) {
      fetchEmployees();
    }
    fetchComplianceData();
  }, [selectedEmployee, selectedYear]);

  const fetchEmployees = async () => {
    try {
      const response = await fetch("/api/users?role=employee,manager", {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setEmployees(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const fetchComplianceData = async () => {
    try {
      setLoading(true);
      const endpoint =
        selectedEmployee === "me"
          ? `/api/leaves/compliance/me?year=${selectedYear}`
          : `/api/leaves/compliance/${selectedEmployee}?year=${selectedYear}`;

      const response = await fetch(endpoint, {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setComplianceData(data.data);
      }
    } catch (error) {
      console.error("Error fetching compliance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getComplianceStatusColor = (compliant) => {
    return compliant ? "text-green-600" : "text-red-600";
  };

  const getComplianceStatusBg = (compliant) => {
    return compliant
      ? "bg-green-50 border-green-200"
      : "bg-red-50 border-red-200";
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 3 }, (_, i) => currentYear - 1 + i);

  if (!hasPerm("leaves-view")) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500 text-center">
          You don't have permission to view leave compliance.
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
              Leave Compliance Report
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Monitor leave policy compliance and violations
            </p>
          </div>

          <div className="flex items-center space-x-4">
            {/* Year Selector */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

            {/* Employee Selector */}
            {showAllEmployees && hasPerm("leaves-view-all") && (
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="me">My Compliance</option>
                {employees.map((employee) => (
                  <option key={employee._id} value={employee._id}>
                    {employee.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Compliance Status */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading compliance data...</p>
          </div>
        ) : !complianceData ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No compliance data available</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Overall Status */}
            <div
              className={`rounded-lg border p-4 ${getComplianceStatusBg(
                complianceData.compliant
              )}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3
                    className={`text-lg font-medium ${getComplianceStatusColor(
                      complianceData.compliant
                    )}`}
                  >
                    {complianceData.compliant ? "Compliant" : "Non-Compliant"}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Leave usage for {selectedYear}
                  </p>
                </div>

                <div className="text-right">
                  <div
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      complianceData.compliant
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {complianceData.compliant ? (
                      <svg
                        className="w-4 h-4 mr-1"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-4 h-4 mr-1"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    {complianceData.violations.length} violation
                    {complianceData.violations.length !== 1 ? "s" : ""}
                  </div>
                </div>
              </div>
            </div>

            {/* Violations */}
            {complianceData.violations.length > 0 && (
              <div>
                <h4 className="text-md font-medium text-red-800 mb-3">
                  Policy Violations
                </h4>
                <div className="space-y-3">
                  {complianceData.violations.map((violation, index) => (
                    <div
                      key={index}
                      className="bg-red-50 border border-red-200 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="text-sm font-medium text-red-800 capitalize">
                            {violation.leaveType} Leave Violation
                          </h5>
                          <p className="text-sm text-red-700 mt-1">
                            {violation.message}
                          </p>
                        </div>

                        <div className="text-right">
                          <div className="text-sm font-medium text-red-800">
                            {violation.used}/{violation.limit} days
                          </div>
                          <div className="text-xs text-red-600">
                            Excess: {violation.excess} days
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="w-full bg-red-200 rounded-full h-2">
                          <div
                            className="bg-red-600 h-2 rounded-full"
                            style={{
                              width: `${Math.min(
                                (violation.used / violation.limit) * 100,
                                100
                              )}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warnings */}
            {complianceData.warnings.length > 0 && (
              <div>
                <h4 className="text-md font-medium text-yellow-800 mb-3">
                  Warnings
                </h4>
                <div className="space-y-3">
                  {complianceData.warnings.map((warning, index) => (
                    <div
                      key={index}
                      className="bg-yellow-50 border border-yellow-200 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="text-sm font-medium text-yellow-800 capitalize">
                            {warning.leaveType} Leave Warning
                          </h5>
                          <p className="text-sm text-yellow-700 mt-1">
                            {warning.message}
                          </p>
                        </div>

                        <div className="text-right">
                          <div className="text-sm font-medium text-yellow-800">
                            {warning.used}/{warning.limit} days
                          </div>
                          <div className="text-xs text-yellow-600">
                            Remaining: {warning.remaining} days
                          </div>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="w-full bg-yellow-200 rounded-full h-2">
                          <div
                            className="bg-yellow-600 h-2 rounded-full"
                            style={{
                              width: `${(warning.used / warning.limit) * 100}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* All Good Message */}
            {complianceData.compliant &&
              complianceData.violations.length === 0 &&
              complianceData.warnings.length === 0 && (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg
                      className="w-8 h-8 text-green-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-green-800">
                    All Good!
                  </h3>
                  <p className="text-sm text-green-600 mt-1">
                    Leave usage is within policy limits with no violations or
                    warnings.
                  </p>
                </div>
              )}

            {/* Action Recommendations */}
            {(complianceData.violations.length > 0 ||
              complianceData.warnings.length > 0) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-800 mb-2">
                  Recommendations
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  {complianceData.violations.length > 0 && (
                    <li>• Review leave requests that exceeded policy limits</li>
                  )}
                  {complianceData.warnings.length > 0 && (
                    <li>
                      • Monitor upcoming leave requests to avoid policy
                      violations
                    </li>
                  )}
                  <li>
                    • Consider adjusting leave policies if violations are
                    frequent
                  </li>
                  <li>• Ensure proper approval workflows are followed</li>
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaveComplianceReport;
