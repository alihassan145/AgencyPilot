import React, { useState } from "react";

const AuditReportGenerator = ({ onClose }) => {
  const [reportConfig, setReportConfig] = useState({
    reportType: "comprehensive",
    startDate: "",
    endDate: "",
    includeActions: [],
    includeUsers: [],
    format: "pdf",
    includeCharts: true,
    includeDetails: true,
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const actionTypes = [
    { value: "role_change", label: "Role Changes" },
    { value: "permission_update", label: "Permission Updates" },
    { value: "access_attempt", label: "Access Attempts" },
    { value: "login_success", label: "Successful Logins" },
    { value: "login_failed", label: "Failed Logins" },
    { value: "user_created", label: "User Created" },
    { value: "user_deleted", label: "User Deleted" },
    { value: "suspicious_activity", label: "Suspicious Activities" },
    { value: "role_escalation_attempt", label: "Role Escalation Attempts" },
  ];

  const reportTypes = [
    { value: "comprehensive", label: "Comprehensive Audit Report" },
    { value: "security", label: "Security Incidents Report" },
    { value: "user_activity", label: "User Activity Report" },
    { value: "role_changes", label: "Role Changes Report" },
    { value: "login_activity", label: "Login Activity Report" },
  ];

  const handleConfigChange = (key, value) => {
    setReportConfig((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleActionToggle = (action) => {
    setReportConfig((prev) => ({
      ...prev,
      includeActions: prev.includeActions.includes(action)
        ? prev.includeActions.filter((a) => a !== action)
        : [...prev.includeActions, action],
    }));
  };

  const generateReport = async () => {
    try {
      setGenerating(true);
      setError(null);

      // Validate required fields
      if (!reportConfig.startDate || !reportConfig.endDate) {
        throw new Error("Start date and end date are required");
      }

      if (new Date(reportConfig.startDate) > new Date(reportConfig.endDate)) {
        throw new Error("Start date must be before end date");
      }

      // Fetch audit data based on configuration
      const queryParams = new URLSearchParams();
      queryParams.append("startDate", reportConfig.startDate);
      queryParams.append("endDate", reportConfig.endDate);
      queryParams.append("limit", "10000");

      let auditData = [];
      let stats = null;

      if (
        reportConfig.reportType === "comprehensive" ||
        reportConfig.includeActions.length === 0
      ) {
        // Fetch all data
        const [auditResponse, statsResponse] = await Promise.all([
          fetch(`/api/audit?${queryParams}`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }),
          fetch(`/api/audit/stats?${queryParams}`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }),
        ]);

        if (!auditResponse.ok || !statsResponse.ok) {
          throw new Error("Failed to fetch audit data");
        }

        auditData = await auditResponse.json();
        stats = await statsResponse.json();
      } else {
        // Fetch specific action types
        const promises = reportConfig.includeActions.map((action) => {
          const actionParams = new URLSearchParams(queryParams);
          actionParams.append("action", action);
          return fetch(`/api/audit?${actionParams}`, {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          });
        });

        const responses = await Promise.all(promises);
        const dataArrays = await Promise.all(responses.map((r) => r.json()));
        auditData = dataArrays.flat();

        // Get stats
        const statsResponse = await fetch(`/api/audit/stats?${queryParams}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        stats = await statsResponse.json();
      }

      // Generate report based on format
      if (reportConfig.format === "pdf") {
        await generatePDFReport(auditData, stats);
      } else if (reportConfig.format === "excel") {
        await generateExcelReport(auditData, stats);
      } else {
        await generateJSONReport(auditData, stats);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const generatePDFReport = async (auditData, stats) => {
    // For now, we'll create a comprehensive HTML report and let the browser handle PDF generation
    const reportHTML = generateReportHTML(auditData, stats);

    const printWindow = window.open("", "_blank");
    printWindow.document.write(reportHTML);
    printWindow.document.close();
    printWindow.focus();

    // Trigger print dialog
    setTimeout(() => {
      printWindow.print();
    }, 1000);
  };

  const generateExcelReport = async (auditData, stats) => {
    // Create CSV format for Excel compatibility
    const csvHeaders = [
      "Timestamp",
      "Action",
      "User",
      "Target User",
      "Resource",
      "IP Address",
      "Granted",
      "Details",
    ];

    const csvRows = auditData.map((entry) => [
      new Date(entry.createdAt).toLocaleString(),
      entry.action,
      entry.userId?.name || entry.userId || "",
      entry.targetUserId?.name || entry.targetUserId || "",
      entry.resource || "",
      entry.ipAddress || "",
      entry.granted !== undefined ? (entry.granted ? "Yes" : "No") : "",
      entry.details?.description || JSON.stringify(entry.details || {}),
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map((row) => row.map((field) => `"${field}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-report-${reportConfig.startDate}-to-${reportConfig.endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const generateJSONReport = async (auditData, stats) => {
    const report = {
      generatedAt: new Date().toISOString(),
      reportType: reportConfig.reportType,
      dateRange: {
        start: reportConfig.startDate,
        end: reportConfig.endDate,
      },
      summary: {
        totalEvents: auditData.length,
        ...stats,
      },
      data: auditData,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-report-${reportConfig.startDate}-to-${reportConfig.endDate}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const generateReportHTML = (auditData, stats) => {
    const formatActionType = (action) => {
      return action
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
    };

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Audit Report - ${reportConfig.startDate} to ${
      reportConfig.endDate
    }</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .summary { background: #f5f5f5; padding: 20px; margin-bottom: 30px; }
          .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
          .stat-card { background: white; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .action-badge { padding: 2px 8px; border-radius: 12px; font-size: 12px; }
          .action-role_change { background: #fef3c7; color: #92400e; }
          .action-permission_update { background: #dbeafe; color: #1e40af; }
          .action-access_attempt { background: #fee2e2; color: #dc2626; }
          .action-login_success { background: #d1fae5; color: #065f46; }
          .action-login_failed { background: #fee2e2; color: #dc2626; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Audit Report</h1>
          <p><strong>Report Type:</strong> ${
            reportTypes.find((t) => t.value === reportConfig.reportType)?.label
          }</p>
          <p><strong>Date Range:</strong> ${reportConfig.startDate} to ${
      reportConfig.endDate
    }</p>
          <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
        </div>

        <div class="summary">
          <h2>Executive Summary</h2>
          <div class="stats-grid">
            <div class="stat-card">
              <h3>Total Events</h3>
              <p style="font-size: 24px; margin: 0;">${auditData.length}</p>
            </div>
            <div class="stat-card">
              <h3>Failed Access Attempts</h3>
              <p style="font-size: 24px; margin: 0;">${
                stats?.failedAccess || 0
              }</p>
            </div>
            <div class="stat-card">
              <h3>Action Types</h3>
              <p style="font-size: 24px; margin: 0;">${
                stats?.actionBreakdown?.length || 0
              }</p>
            </div>
          </div>
        </div>

        ${
          reportConfig.includeCharts && stats?.actionBreakdown
            ? `
        <div style="margin-bottom: 30px;">
          <h2>Action Breakdown</h2>
          <table>
            <thead>
              <tr>
                <th>Action Type</th>
                <th>Count</th>
                <th>Last Occurrence</th>
              </tr>
            </thead>
            <tbody>
              ${stats.actionBreakdown
                .map(
                  (action) => `
                <tr>
                  <td>${formatActionType(action._id)}</td>
                  <td>${action.count}</td>
                  <td>${new Date(action.lastOccurrence).toLocaleString()}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
        `
            : ""
        }

        ${
          reportConfig.includeDetails
            ? `
        <div>
          <h2>Detailed Audit Log</h2>
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>User</th>
                <th>Target</th>
                <th>IP Address</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${auditData
                .slice(0, 1000)
                .map(
                  (entry) => `
                <tr>
                  <td>${new Date(entry.createdAt).toLocaleString()}</td>
                  <td>
                    <span class="action-badge action-${entry.action}">
                      ${formatActionType(entry.action)}
                    </span>
                  </td>
                  <td>${entry.userId?.name || entry.userId || "System"}</td>
                  <td>${
                    entry.targetUserId?.name || entry.targetUserId || "-"
                  }</td>
                  <td>${entry.ipAddress || "-"}</td>
                  <td>${
                    entry.granted !== undefined
                      ? entry.granted
                        ? "Success"
                        : "Failed"
                      : "-"
                  }</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
          ${
            auditData.length > 1000
              ? `<p><em>Note: Only first 1000 entries shown. Download full report for complete data.</em></p>`
              : ""
          }
        </div>
        `
            : ""
        }
      </body>
      </html>
    `;
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-medium text-gray-900">
              Generate Audit Report
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-400">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Report Configuration */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">
                Report Configuration
              </h4>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Report Type
                  </label>
                  <select
                    value={reportConfig.reportType}
                    onChange={(e) =>
                      handleConfigChange("reportType", e.target.value)
                    }
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {reportTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={reportConfig.startDate}
                      onChange={(e) =>
                        handleConfigChange("startDate", e.target.value)
                      }
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={reportConfig.endDate}
                      onChange={(e) =>
                        handleConfigChange("endDate", e.target.value)
                      }
                      className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Output Format
                  </label>
                  <select
                    value={reportConfig.format}
                    onChange={(e) =>
                      handleConfigChange("format", e.target.value)
                    }
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="pdf">PDF Report</option>
                    <option value="excel">Excel/CSV</option>
                    <option value="json">JSON Data</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={reportConfig.includeCharts}
                      onChange={(e) =>
                        handleConfigChange("includeCharts", e.target.checked)
                      }
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">
                      Include charts and statistics
                    </span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={reportConfig.includeDetails}
                      onChange={(e) =>
                        handleConfigChange("includeDetails", e.target.checked)
                      }
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">
                      Include detailed audit log
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Action Types Selection */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">
                Include Action Types
              </h4>
              <p className="text-sm text-gray-600 mb-4">
                Leave empty to include all action types, or select specific
                types to filter.
              </p>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {actionTypes.map((action) => (
                  <label key={action.value} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={reportConfig.includeActions.includes(
                        action.value
                      )}
                      onChange={() => handleActionToggle(action.value)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">
                      {action.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-4">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={generateReport}
              disabled={
                generating || !reportConfig.startDate || !reportConfig.endDate
              }
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? "Generating..." : "Generate Report"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditReportGenerator;
