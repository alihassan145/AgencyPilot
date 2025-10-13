import React from "react";

const LeadsPerformanceChart = ({ data }) => {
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
              d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p>No performance data available</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatPercentage = (value) => {
    return `${(value || 0).toFixed(1)}%`;
  };

  // Sort data by conversion rate descending
  const sortedData = [...data].sort(
    (a, b) => b.conversionRate - a.conversionRate
  );
  const maxConversionRate = Math.max(
    ...data.map((item) => item.conversionRate)
  );

  return (
    <div className="space-y-4">
      {/* Performance Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Team Member
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Leads
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Converted
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Lost
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Conversion Rate
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Total Value
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Converted Value
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedData.map((item, index) => {
              const conversionRateWidth =
                maxConversionRate > 0
                  ? (item.conversionRate / maxConversionRate) * 100
                  : 0;

              return (
                <tr
                  key={item._id}
                  className={`hover:bg-gray-50 ${
                    index === 0 ? "bg-green-50" : ""
                  }`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-8 w-8">
                        <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-700">
                            {item.userName?.charAt(0)?.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {item.userName}
                          {index === 0 && (
                            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Top Performer
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500">
                          {item.userEmail}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    {item.totalLeads}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600 font-medium">
                    {item.convertedLeads}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-red-600">
                    {item.lostLeads}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <div className="flex-1 max-w-20">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all duration-300 ${
                              item.conversionRate >= 30
                                ? "bg-green-500"
                                : item.conversionRate >= 20
                                ? "bg-yellow-500"
                                : item.conversionRate >= 10
                                ? "bg-orange-500"
                                : "bg-red-500"
                            }`}
                            style={{ width: `${conversionRateWidth}%` }}
                          ></div>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-medium ${
                          item.conversionRate >= 30
                            ? "text-green-600"
                            : item.conversionRate >= 20
                            ? "text-yellow-600"
                            : item.conversionRate >= 10
                            ? "text-orange-600"
                            : "text-red-600"
                        }`}
                      >
                        {formatPercentage(item.conversionRate)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                    {formatCurrency(item.totalValue)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-green-600 font-medium">
                    {formatCurrency(item.convertedValue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Performance Summary */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="text-sm font-medium text-blue-600">Total Leads</div>
          <div className="text-2xl font-bold text-blue-900">
            {data.reduce((sum, item) => sum + item.totalLeads, 0)}
          </div>
        </div>

        <div className="bg-green-50 p-4 rounded-lg">
          <div className="text-sm font-medium text-green-600">
            Total Converted
          </div>
          <div className="text-2xl font-bold text-green-900">
            {data.reduce((sum, item) => sum + item.convertedLeads, 0)}
          </div>
        </div>

        <div className="bg-purple-50 p-4 rounded-lg">
          <div className="text-sm font-medium text-purple-600">
            Avg Conversion Rate
          </div>
          <div className="text-2xl font-bold text-purple-900">
            {formatPercentage(
              data.length > 0
                ? data.reduce((sum, item) => sum + item.conversionRate, 0) /
                    data.length
                : 0
            )}
          </div>
        </div>

        <div className="bg-orange-50 p-4 rounded-lg">
          <div className="text-sm font-medium text-orange-600">Total Value</div>
          <div className="text-2xl font-bold text-orange-900">
            {formatCurrency(
              data.reduce((sum, item) => sum + (item.convertedValue || 0), 0)
            )}
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="mt-6 bg-gray-50 p-4 rounded-lg">
        <h4 className="text-sm font-medium text-gray-900 mb-2">
          Performance Insights
        </h4>
        <div className="space-y-1 text-sm text-gray-600">
          {data.length > 0 && (
            <>
              <p>
                • Best performer:{" "}
                <span className="font-medium">{sortedData[0]?.userName}</span>{" "}
                with {formatPercentage(sortedData[0]?.conversionRate)}{" "}
                conversion rate
              </p>
              <p>
                • Average leads per person:{" "}
                <span className="font-medium">
                  {Math.round(
                    data.reduce((sum, item) => sum + item.totalLeads, 0) /
                      data.length
                  )}
                </span>
              </p>
              <p>
                • Team conversion rate:{" "}
                <span className="font-medium">
                  {formatPercentage(
                    (data.reduce((sum, item) => sum + item.convertedLeads, 0) /
                      data.reduce((sum, item) => sum + item.totalLeads, 0)) *
                      100
                  )}
                </span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadsPerformanceChart;
