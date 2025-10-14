import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchLeadsStats,
  fetchPipelineOverview,
  fetchPerformanceMetrics,
  fetchSourceAnalysis,
  fetchFollowUpLeads,
  fetchOverdueLeads,
} from "../store/leadsSlice";
import { LoadingStates } from "./LoadingStates";
import { StandardButton } from "./StandardButton";
import LeadsPipelineChart from "./LeadsPipelineChart";
import LeadsPerformanceChart from "./LeadsPerformanceChart";
import LeadsSourceChart from "./LeadsSourceChart";
import LeadsFollowUpList from "./LeadsFollowUpList";
import { usePermissions } from "../hooks/usePermissions";
import AccessDenied from "./AccessDenied";

const LeadsAnalyticsDashboard = () => {
  const dispatch = useDispatch();
  const { loading: permsLoading, getAccessLevel } = usePermissions();
  const leadsAccess = getAccessLevel("leads");
  const {
    stats,
    pipelineOverview,
    performanceMetrics,
    sourceAnalysis,
    followUpLeads,
    overdueLeads,
    statsLoading,
    pipelineLoading,
    performanceLoading,
    sourceLoading,
    followUpLoading,
    overdueLoading,
  } = useSelector((state) => state.leads);

  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: "",
  });

  const [refreshing, setRefreshing] = useState(false);

  // Load initial data (only when user has team/all leads access)
  useEffect(() => {
    if (permsLoading) return;
    if (leadsAccess !== "team" && leadsAccess !== "all") return;
    loadAnalyticsData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, permsLoading, leadsAccess]);

  // Reload data when date range changes (only when user has team/all leads access)
  useEffect(() => {
    if (permsLoading) return;
    if (leadsAccess !== "team" && leadsAccess !== "all") return;
    if (dateRange.startDate || dateRange.endDate) {
      loadAnalyticsData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange, dispatch, permsLoading, leadsAccess]);

  const loadAnalyticsData = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        dispatch(fetchLeadsStats()),
        dispatch(fetchPipelineOverview(dateRange)),
        dispatch(fetchPerformanceMetrics(dateRange)),
        dispatch(fetchSourceAnalysis(dateRange)),
        dispatch(fetchFollowUpLeads()),
        dispatch(fetchOverdueLeads()),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleDateRangeChange = (field, value) => {
    setDateRange((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const clearDateRange = () => {
    setDateRange({
      startDate: "",
      endDate: "",
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount || 0);
  };

  const formatPercentage = (value) => {
    return `${(value || 0).toFixed(1)}%`;
  };

  // Permission-aware rendering and loading states
  if (permsLoading) {
    return (
      <div className="space-y-6">
        <LoadingStates.LoadingSpinner />
      </div>
    );
  }

  if (leadsAccess !== "team" && leadsAccess !== "all") {
    return (
      <div className="space-y-4">
        <AccessDenied resource="leads" action="view" />
        <div className="bg-yellow-50 border border-yellow-200 rounded p-4 text-yellow-800">
          Analytics require at least team-level access. Please contact an administrator if you need broader visibility.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Date Range Filter */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Leads Analytics
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">From:</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) =>
                  handleDateRangeChange("startDate", e.target.value)
                }
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">To:</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) =>
                  handleDateRangeChange("endDate", e.target.value)
                }
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {(dateRange.startDate || dateRange.endDate) && (
              <StandardButton
                variant="outline"
                size="sm"
                onClick={clearDateRange}
              >
                Clear
              </StandardButton>
            )}

            <StandardButton
              size="sm"
              onClick={loadAnalyticsData}
              loading={refreshing}
            >
              Refresh
            </StandardButton>
          </div>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsLoading ? (
          <LoadingStates.LoadingSpinner />
        ) : (
          <>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">
                    Total Leads
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats?.totalLeads || 0}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <svg
                    className="w-6 h-6 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">Converted</p>
                  <p className="text-2xl font-bold text-green-600">
                    {stats?.convertedLeads || 0}
                  </p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <svg
                    className="w-6 h-6 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">
                    Conversion Rate
                  </p>
                  <p className="text-2xl font-bold text-purple-600">
                    {formatPercentage(stats?.conversionRate)}
                  </p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <svg
                    className="w-6 h-6 text-purple-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">
                    Pipeline Value
                  </p>
                  <p className="text-2xl font-bold text-orange-600">
                    {formatCurrency(pipelineOverview?.totalPipelineValue)}
                  </p>
                </div>
                <div className="p-3 bg-orange-100 rounded-full">
                  <svg
                    className="w-6 h-6 text-orange-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline Overview Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Pipeline Overview
          </h3>
          {pipelineLoading ? (
            <LoadingStates.Card />
          ) : (
            <LeadsPipelineChart data={pipelineOverview?.pipeline || []} />
          )}
        </div>

        {/* Source Analysis Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Lead Sources
          </h3>
          {sourceLoading ? (
            <LoadingStates.Card />
          ) : (
            <LeadsSourceChart data={sourceAnalysis || []} />
          )}
        </div>
      </div>

      {/* Performance Metrics Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Team Performance
          </h3>
        </div>
        <div className="p-6">
          {performanceLoading ? (
            <LoadingStates.Table />
          ) : (
            <LeadsPerformanceChart data={performanceMetrics || []} />
          )}
        </div>
      </div>

      {/* Follow-up and Overdue Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Follow-up Leads */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Follow-up Required ({followUpLeads?.length || 0})
            </h3>
          </div>
          <div className="p-6">
          {followUpLoading ? (
            <LoadingStates.Table />
          ) : (
            <LeadsFollowUpList leads={followUpLeads || []} type="followup" />
          )}
          </div>
        </div>

        {/* Overdue Leads */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Overdue Leads ({overdueLeads?.length || 0})
            </h3>
          </div>
          <div className="p-6">
            {overdueLoading ? (
              <LoadingStates.Table />
            ) : (
              <LeadsFollowUpList leads={overdueLeads || []} type="overdue" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LeadsAnalyticsDashboard;
