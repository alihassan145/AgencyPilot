import React from "react";

const LeadsPipelineChart = ({ data }) => {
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
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <p>No pipeline data available</p>
        </div>
      </div>
    );
  }

  const statusConfig = {
    new: { label: "New", color: "bg-blue-500", textColor: "text-blue-700" },
    contacted: {
      label: "Contacted",
      color: "bg-yellow-500",
      textColor: "text-yellow-700",
    },
    inprogress: {
      label: "In Progress",
      color: "bg-purple-500",
      textColor: "text-purple-700",
    },
    converted: {
      label: "Converted",
      color: "bg-green-500",
      textColor: "text-green-700",
    },
    lost: { label: "Lost", color: "bg-red-500", textColor: "text-red-700" },
  };

  const maxCount = Math.max(...data.map((item) => item.count));
  const totalValue = data.reduce(
    (sum, item) => sum + (item.totalValue || 0),
    0
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  return (
    <div className="space-y-4">
      {/* Pipeline Bars */}
      <div className="space-y-3">
        {data.map((item) => {
          const config = statusConfig[item._id] || statusConfig.new;
          const percentage = maxCount > 0 ? (item.count / maxCount) * 100 : 0;
          const valuePercentage =
            totalValue > 0 ? ((item.totalValue || 0) / totalValue) * 100 : 0;

          return (
            <div key={item._id} className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${config.color}`}></div>
                  <span className="text-sm font-medium text-gray-700">
                    {config.label}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">
                    {item.count}
                  </div>
                  <div className="text-xs text-gray-500">
                    {formatCurrency(item.totalValue)}
                  </div>
                </div>
              </div>

              {/* Count Bar */}
              <div className="relative">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${config.color} transition-all duration-300`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Value Bar */}
              <div className="relative">
                <div className="w-full bg-gray-100 rounded-full h-1">
                  <div
                    className={`h-1 rounded-full ${config.color} opacity-60 transition-all duration-300`}
                    style={{ width: `${valuePercentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Stats */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {data.reduce((sum, item) => sum + item.count, 0)}
            </div>
            <div className="text-xs text-gray-500">Total Leads</div>
          </div>
          <div>
            <div className="text-lg font-semibold text-gray-900">
              {formatCurrency(totalValue)}
            </div>
            <div className="text-xs text-gray-500">Total Value</div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 text-xs text-gray-500">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            <span>Count</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-1 bg-gray-400 rounded-full opacity-60"></div>
            <span>Value</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadsPipelineChart;
