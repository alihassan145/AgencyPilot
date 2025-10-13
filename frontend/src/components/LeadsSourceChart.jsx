import React from "react";

const LeadsSourceChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="text-center">
          <svg
            className="mx-auto h-12 w-12 text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
            />
          </svg>
          <p>No source data available</p>
        </div>
      </div>
    );
  }

  const sourceConfig = {
    website: {
      label: "Website",
      color: "bg-blue-500",
      borderColor: "border-blue-500",
    },
    referral: {
      label: "Referral",
      color: "bg-green-500",
      borderColor: "border-green-500",
    },
    social_media: {
      label: "Social Media",
      color: "bg-purple-500",
      borderColor: "border-purple-500",
    },
    cold_call: {
      label: "Cold Call",
      color: "bg-orange-500",
      borderColor: "border-orange-500",
    },
    email_campaign: {
      label: "Email Campaign",
      color: "bg-pink-500",
      borderColor: "border-pink-500",
    },
    other: {
      label: "Other",
      color: "bg-gray-500",
      borderColor: "border-gray-500",
    },
  };

  const totalLeads = data.reduce((sum, item) => sum + item.totalLeads, 0);
  const maxLeads = Math.max(...data.map((item) => item.totalLeads));

  const formatPercentage = (value) => {
    return `${(value || 0).toFixed(1)}%`;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  // Sort data by total leads descending
  const sortedData = [...data].sort((a, b) => b.totalLeads - a.totalLeads);

  return (
    <div className="space-y-4">
      {/* Source Breakdown */}
      <div className="space-y-3">
        {sortedData.map((item) => {
          const config = sourceConfig[item.source] || sourceConfig.other;
          const percentage =
            totalLeads > 0 ? (item.totalLeads / totalLeads) * 100 : 0;
          const barWidth =
            maxLeads > 0 ? (item.totalLeads / maxLeads) * 100 : 0;

          return (
            <div key={item.source} className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${config.color}`}></div>
                  <span className="text-sm font-medium text-gray-700">
                    {config.label}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">
                    {item.totalLeads} ({percentage.toFixed(1)}%)
                  </div>
                  <div className="text-xs text-gray-500">
                    {formatPercentage(item.conversionRate)} conversion
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="relative">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${config.color} transition-all duration-300`}
                    style={{ width: `${barWidth}%` }}
                  ></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Stats Table */}
      <div className="mt-6 overflow-hidden">
        <table className="min-w-full text-xs">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-500 uppercase tracking-wider">
                Source
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-500 uppercase tracking-wider">
                Leads
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-500 uppercase tracking-wider">
                Converted
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-500 uppercase tracking-wider">
                Rate
              </th>
              <th className="px-3 py-2 text-right font-medium text-gray-500 uppercase tracking-wider">
                Value
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {sortedData.map((item) => {
              const config = sourceConfig[item.source] || sourceConfig.other;
              return (
                <tr key={item.source} className="hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-2 h-2 rounded-full ${config.color}`}
                      ></div>
                      <span className="text-gray-900">{config.label}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right text-gray-900">
                    {item.totalLeads}
                  </td>
                  <td className="px-3 py-2 text-right text-gray-900">
                    {item.convertedLeads}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <span
                      className={`font-medium ${
                        item.conversionRate >= 20
                          ? "text-green-600"
                          : item.conversionRate >= 10
                          ? "text-yellow-600"
                          : "text-red-600"
                      }`}
                    >
                      {formatPercentage(item.conversionRate)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right text-gray-900">
                    {formatCurrency(item.convertedValue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {totalLeads}
            </div>
            <div className="text-xs text-gray-500">Total Leads</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {data.reduce((sum, item) => sum + item.convertedLeads, 0)}
            </div>
            <div className="text-xs text-gray-500">Converted</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {formatCurrency(
                data.reduce((sum, item) => sum + (item.convertedValue || 0), 0)
              )}
            </div>
            <div className="text-xs text-gray-500">Total Value</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadsSourceChart;
