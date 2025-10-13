import React, { useState, useEffect } from "react";
import { usePermissions } from "../hooks/usePermissions";

const LeaveBalanceTracker = ({
  employeeId = null,
  showAllEmployees = false,
}) => {
  const { hasPerm } = usePermissions();
  const [balanceData, setBalanceData] = useState({});
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(employeeId || "me");
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (showAllEmployees && hasPerm("leaves-view-all")) {
      fetchEmployees();
    }
    fetchBalanceData();
  }, [selectedEmployee, selectedYear, showAllEmployees]);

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

  const fetchBalanceData = async () => {
    try {
      setLoading(true);
      const endpoint =
        selectedEmployee === "me"
          ? `/api/leaves/balance/me?year=${selectedYear}`
          : `/api/leaves/balance/${selectedEmployee}?year=${selectedYear}`;

      const response = await fetch(endpoint, {
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setBalanceData(data.data || {});
      }
    } catch (error) {
      console.error("Error fetching balance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getBalanceColor = (used, maxAllowed) => {
    if (maxAllowed === 0) return "bg-gray-200";

    const percentage = (used / maxAllowed) * 100;
    if (percentage >= 90) return "bg-red-500";
    if (percentage >= 75) return "bg-orange-500";
    if (percentage >= 50) return "bg-yellow-500";
    return "bg-green-500";
  };

  const getBalanceStatus = (used, maxAllowed) => {
    if (maxAllowed === 0) return "No allocation";

    const percentage = (used / maxAllowed) * 100;
    if (percentage >= 90) return "Critical";
    if (percentage >= 75) return "High usage";
    if (percentage >= 50) return "Moderate usage";
    return "Low usage";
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

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 3 }, (_, i) => currentYear - 1 + i);

  if (!hasPerm("leaves-view")) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-500 text-center">
          You don't have permission to view leave balances.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Leave Balance Tracker
          </h2>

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
                <option value="me">My Balance</option>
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

      {/* Balance Cards */}
      <div className="p-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-32 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        ) : Object.keys(balanceData).length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">No leave balance data available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(balanceData).map(([leaveType, balance]) => (
              <div
                key={leaveType}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-900">
                    {leaveTypeLabels[leaveType] || leaveType}
                  </h3>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      balance.remaining > 0
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {balance.remaining} left
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Used: {balance.used}</span>
                    <span>Total: {balance.maxAllowed}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${getBalanceColor(
                        balance.used,
                        balance.maxAllowed
                      )}`}
                      style={{
                        width: `${
                          balance.maxAllowed > 0
                            ? Math.min(
                                (balance.used / balance.maxAllowed) * 100,
                                100
                              )
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>

                {/* Stats */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Available:</span>
                    <span className="font-medium text-gray-900">
                      {balance.remaining} days
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Status:</span>
                    <span
                      className={`font-medium ${
                        balance.remaining > balance.maxAllowed * 0.5
                          ? "text-green-600"
                          : balance.remaining > 0
                          ? "text-yellow-600"
                          : "text-red-600"
                      }`}
                    >
                      {getBalanceStatus(balance.used, balance.maxAllowed)}
                    </span>
                  </div>
                </div>

                {/* Usage Percentage */}
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Usage</span>
                    <span className="text-xs font-medium text-gray-700">
                      {balance.maxAllowed > 0
                        ? Math.round((balance.used / balance.maxAllowed) * 100)
                        : 0}
                      %
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary Stats */}
        {!loading && Object.keys(balanceData).length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-medium text-gray-900 mb-3">Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-sm font-medium text-blue-600">
                  Total Allocated
                </p>
                <p className="text-lg font-semibold text-blue-900">
                  {Object.values(balanceData).reduce(
                    (sum, balance) => sum + balance.maxAllowed,
                    0
                  )}{" "}
                  days
                </p>
              </div>
              <div className="bg-orange-50 rounded-lg p-3">
                <p className="text-sm font-medium text-orange-600">
                  Total Used
                </p>
                <p className="text-lg font-semibold text-orange-900">
                  {Object.values(balanceData).reduce(
                    (sum, balance) => sum + balance.used,
                    0
                  )}{" "}
                  days
                </p>
              </div>
              <div className="bg-green-50 rounded-lg p-3">
                <p className="text-sm font-medium text-green-600">
                  Total Remaining
                </p>
                <p className="text-lg font-semibold text-green-900">
                  {Object.values(balanceData).reduce(
                    (sum, balance) => sum + balance.remaining,
                    0
                  )}{" "}
                  days
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaveBalanceTracker;
