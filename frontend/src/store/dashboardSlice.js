import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../api/client";

// Unified dashboard stats fetcher that works for all roles
export const fetchDashboardStats = createAsyncThunk(
  "dashboard/fetchDashboardStats",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/dashboard/stats");
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch dashboard stats"
      );
    }
  }
);

// Fetch recent activities for dashboard
export const fetchRecentActivities = createAsyncThunk(
  "dashboard/fetchRecentActivities",
  async (limit = 10, { rejectWithValue }) => {
    try {
      const response = await api.get(
        `/dashboard/recent-activities?limit=${limit}`
      );
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch recent activities"
      );
    }
  }
);

// Fetch team performance data
export const fetchTeamPerformance = createAsyncThunk(
  "dashboard/fetchTeamPerformance",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/dashboard/team-performance");
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch team performance"
      );
    }
  }
);

// Legacy thunks for backward compatibility
export const fetchAdminStats = fetchDashboardStats;
export const fetchManagerStats = fetchDashboardStats;

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    stats: {
      totalClients: 0,
      activeTasks: 0,
      completedTasks: 0,
      presentToday: 0,
      totalTasks: 0,
      totalEmployees: 0,
      activeLeads: 0,
      convertedLeads: 0,
      employeesOnLeave: 0,
      taskStatusBreakdown: { todo: 0, inprogress: 0, completed: 0 },
      taskCompletionRate: 0,
      attendanceRate: 0,
      leadConversionRate: 0,
      recentActivity: { newTasks: 0, newLeads: 0 },
      scope: {},
    },
    recentActivities: [],
    teamPerformance: [],
    loading: false,
    activitiesLoading: false,
    performanceLoading: false,
    error: null,
    lastUpdated: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    refreshStats: (state) => {
      state.lastUpdated = new Date().toISOString();
    },
  },
  extraReducers: (builder) => {
    builder
      // Dashboard Stats
      .addCase(fetchDashboardStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load dashboard stats";
      })

      // Recent Activities
      .addCase(fetchRecentActivities.pending, (state) => {
        state.activitiesLoading = true;
      })
      .addCase(fetchRecentActivities.fulfilled, (state, action) => {
        state.activitiesLoading = false;
        state.recentActivities = action.payload;
      })
      .addCase(fetchRecentActivities.rejected, (state, action) => {
        state.activitiesLoading = false;
        state.error = action.payload || "Failed to load recent activities";
      })

      // Team Performance
      .addCase(fetchTeamPerformance.pending, (state) => {
        state.performanceLoading = true;
      })
      .addCase(fetchTeamPerformance.fulfilled, (state, action) => {
        state.performanceLoading = false;
        state.teamPerformance = action.payload;
      })
      .addCase(fetchTeamPerformance.rejected, (state, action) => {
        state.performanceLoading = false;
        state.error = action.payload || "Failed to load team performance";
      });
  },
});

export const { clearError, refreshStats } = dashboardSlice.actions;
export default dashboardSlice.reducer;
