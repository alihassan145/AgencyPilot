import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../api/client";

export const fetchPayrollConfig = createAsyncThunk(
  "payroll/fetchConfig",
  async () => {
    const { data } = await api.get("/payroll/config");
    return data || {};
  }
);

export const updatePayrollConfig = createAsyncThunk(
  "payroll/updateConfig",
  async (payload) => {
    const { data } = await api.post("/payroll/config", payload);
    return data;
  }
);

export const fetchMyEarnings = createAsyncThunk(
  "payroll/fetchMyEarnings",
  async (params = {}) => {
    const { data } = await api.get("/payroll/me", { params });
    return data || {};
  }
);

// New actions for enhanced payroll functionality (Requirements 15.4, 15.5)
export const fetchMyPayrollDetails = createAsyncThunk(
  "payroll/fetchMyPayrollDetails",
  async (params = {}) => {
    const { data } = await api.get("/payroll/my-details", { params });
    return data || {};
  }
);

export const fetchPayrollBreakdown = createAsyncThunk(
  "payroll/fetchPayrollBreakdown",
  async (recordId) => {
    const { data } = await api.get(`/payroll/breakdown/${recordId}`);
    return data || {};
  }
);

export const fetchPayrollAnalytics = createAsyncThunk(
  "payroll/fetchPayrollAnalytics",
  async (params = {}) => {
    const { data } = await api.get("/payroll/analytics", { params });
    return data || {};
  }
);

export const exportPersonalPayroll = createAsyncThunk(
  "payroll/exportPersonalPayroll",
  async (params = {}) => {
    const response = await api.get("/payroll/export/personal", {
      params,
      responseType: "blob",
    });
    return response.data;
  }
);

export const fetchPayrollRecords = createAsyncThunk(
  "payroll/fetchPayrollRecords",
  async (params = {}) => {
    const { data } = await api.get("/payroll/records", { params });
    return data || {};
  }
);

const payrollSlice = createSlice({
  name: "payroll",
  initialState: {
    config: {},
    myEarnings: {},
    myPayrollDetails: {},
    payrollBreakdown: {},
    payrollAnalytics: {},
    payrollRecords: {},
    loading: false,
    error: null,
  },
  reducers: {
    clearPayrollError: (state) => {
      state.error = null;
    },
    clearPayrollBreakdown: (state) => {
      state.payrollBreakdown = {};
    },
  },
  extraReducers: (builder) => {
    builder
      // Existing cases
      .addCase(fetchPayrollConfig.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPayrollConfig.fulfilled, (state, action) => {
        state.loading = false;
        state.config = action.payload;
      })
      .addCase(fetchPayrollConfig.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed";
      })
      .addCase(updatePayrollConfig.fulfilled, (state, action) => {
        state.config = action.payload;
      })
      .addCase(fetchMyEarnings.fulfilled, (state, action) => {
        state.myEarnings = action.payload;
      })

      // New cases for enhanced functionality
      .addCase(fetchMyPayrollDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyPayrollDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.myPayrollDetails = action.payload;
      })
      .addCase(fetchMyPayrollDetails.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.error?.message || "Failed to fetch payroll details";
      })

      .addCase(fetchPayrollBreakdown.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPayrollBreakdown.fulfilled, (state, action) => {
        state.loading = false;
        state.payrollBreakdown = action.payload;
      })
      .addCase(fetchPayrollBreakdown.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.error?.message || "Failed to fetch payroll breakdown";
      })

      .addCase(fetchPayrollAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPayrollAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.payrollAnalytics = action.payload;
      })
      .addCase(fetchPayrollAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.error?.message || "Failed to fetch payroll analytics";
      })

      .addCase(fetchPayrollRecords.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPayrollRecords.fulfilled, (state, action) => {
        state.loading = false;
        state.payrollRecords = action.payload;
      })
      .addCase(fetchPayrollRecords.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.error?.message || "Failed to fetch payroll records";
      })

      .addCase(exportPersonalPayroll.rejected, (state, action) => {
        state.error = action.error?.message || "Failed to export payroll data";
      });
  },
});

export const { clearPayrollError, clearPayrollBreakdown } =
  payrollSlice.actions;
export default payrollSlice.reducer;
