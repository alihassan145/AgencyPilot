import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiClient } from "../api/client";

// Async thunks for API calls
export const fetchLeads = createAsyncThunk(
  "leads/fetchLeads",
  async (params = {}, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams(params);
      const response = await apiClient.get(`/leads?${queryParams}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch leads"
      );
    }
  }
);

export const fetchLeadById = createAsyncThunk(
  "leads/fetchLeadById",
  async (leadId, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/leads/${leadId}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch lead"
      );
    }
  }
);

export const createLead = createAsyncThunk(
  "leads/createLead",
  async (leadData, { rejectWithValue }) => {
    try {
      const response = await apiClient.post("/leads", leadData);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to create lead"
      );
    }
  }
);

export const updateLead = createAsyncThunk(
  "leads/updateLead",
  async ({ leadId, leadData }, { rejectWithValue }) => {
    try {
      const response = await apiClient.put(`/leads/${leadId}`, leadData);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to update lead"
      );
    }
  }
);

export const deleteLead = createAsyncThunk(
  "leads/deleteLead",
  async (leadId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/leads/${leadId}`);
      return leadId;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to delete lead"
      );
    }
  }
);

export const convertLead = createAsyncThunk(
  "leads/convertLead",
  async ({ leadId, clientData }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/leads/${leadId}/convert`, {
        clientData,
      });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to convert lead"
      );
    }
  }
);

export const addLeadNote = createAsyncThunk(
  "leads/addLeadNote",
  async ({ leadId, content }, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/leads/${leadId}/notes`, {
        content,
      });
      return { leadId, note: response.data.data };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to add note"
      );
    }
  }
);

export const fetchLeadsStats = createAsyncThunk(
  "leads/fetchLeadsStats",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get("/leads/stats");
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch leads stats"
      );
    }
  }
);

export const fetchPipelineOverview = createAsyncThunk(
  "leads/fetchPipelineOverview",
  async (dateRange = {}, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams(dateRange);
      const response = await apiClient.get(`/leads/pipeline?${queryParams}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch pipeline overview"
      );
    }
  }
);

export const fetchPerformanceMetrics = createAsyncThunk(
  "leads/fetchPerformanceMetrics",
  async (dateRange = {}, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams(dateRange);
      const response = await apiClient.get(`/leads/performance?${queryParams}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch performance metrics"
      );
    }
  }
);

export const fetchSourceAnalysis = createAsyncThunk(
  "leads/fetchSourceAnalysis",
  async (dateRange = {}, { rejectWithValue }) => {
    try {
      const queryParams = new URLSearchParams(dateRange);
      const response = await apiClient.get(`/leads/sources?${queryParams}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch source analysis"
      );
    }
  }
);

export const fetchFollowUpLeads = createAsyncThunk(
  "leads/fetchFollowUpLeads",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get("/leads/followup");
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch follow-up leads"
      );
    }
  }
);

export const fetchOverdueLeads = createAsyncThunk(
  "leads/fetchOverdueLeads",
  async (days = 7, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/leads/overdue?days=${days}`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch overdue leads"
      );
    }
  }
);

const initialState = {
  // Leads data
  leads: [],
  currentLead: null,

  // Pagination
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },

  // Filters
  filters: {
    status: "",
    assignedTo: "",
    source: "",
    priority: "",
    search: "",
    startDate: "",
    endDate: "",
  },

  // Sorting
  sortBy: "createdAt",
  sortOrder: "desc",

  // Analytics data
  stats: null,
  pipelineOverview: null,
  performanceMetrics: [],
  sourceAnalysis: [],
  followUpLeads: [],
  overdueLeads: [],

  // Loading states
  loading: false,
  statsLoading: false,
  pipelineLoading: false,
  performanceLoading: false,
  sourceLoading: false,
  followUpLoading: false,
  overdueLoading: false,

  // Error states
  error: null,
  statsError: null,
  pipelineError: null,
  performanceError: null,
  sourceError: null,
  followUpError: null,
  overdueError: null,
};

const leadsSlice = createSlice({
  name: "leads",
  initialState,
  reducers: {
    // Synchronous actions
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },

    clearFilters: (state) => {
      state.filters = initialState.filters;
    },

    setSorting: (state, action) => {
      state.sortBy = action.payload.sortBy;
      state.sortOrder = action.payload.sortOrder;
    },

    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },

    setCurrentLead: (state, action) => {
      state.currentLead = action.payload;
    },

    clearCurrentLead: (state) => {
      state.currentLead = null;
    },

    clearError: (state) => {
      state.error = null;
    },

    clearAllErrors: (state) => {
      state.error = null;
      state.statsError = null;
      state.pipelineError = null;
      state.performanceError = null;
      state.sourceError = null;
      state.followUpError = null;
      state.overdueError = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch leads
    builder
      .addCase(fetchLeads.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeads.fulfilled, (state, action) => {
        state.loading = false;
        state.leads = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchLeads.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch lead by ID
    builder
      .addCase(fetchLeadById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeadById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentLead = action.payload;
      })
      .addCase(fetchLeadById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Create lead
    builder
      .addCase(createLead.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createLead.fulfilled, (state, action) => {
        state.loading = false;
        state.leads.unshift(action.payload);
      })
      .addCase(createLead.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update lead
    builder
      .addCase(updateLead.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateLead.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.leads.findIndex(
          (lead) => lead._id === action.payload._id
        );
        if (index !== -1) {
          state.leads[index] = action.payload;
        }
        if (state.currentLead && state.currentLead._id === action.payload._id) {
          state.currentLead = action.payload;
        }
      })
      .addCase(updateLead.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Delete lead
    builder
      .addCase(deleteLead.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteLead.fulfilled, (state, action) => {
        state.loading = false;
        state.leads = state.leads.filter((lead) => lead._id !== action.payload);
        if (state.currentLead && state.currentLead._id === action.payload) {
          state.currentLead = null;
        }
      })
      .addCase(deleteLead.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Convert lead
    builder
      .addCase(convertLead.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(convertLead.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.leads.findIndex(
          (lead) => lead._id === action.payload.lead._id
        );
        if (index !== -1) {
          state.leads[index] = action.payload.lead;
        }
        if (
          state.currentLead &&
          state.currentLead._id === action.payload.lead._id
        ) {
          state.currentLead = action.payload.lead;
        }
      })
      .addCase(convertLead.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Add lead note
    builder
      .addCase(addLeadNote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addLeadNote.fulfilled, (state, action) => {
        state.loading = false;
        const { leadId, note } = action.payload;
        const lead = state.leads.find((lead) => lead._id === leadId);
        if (lead) {
          lead.notes = lead.notes || [];
          lead.notes.push(note);
        }
        if (state.currentLead && state.currentLead._id === leadId) {
          state.currentLead.notes = state.currentLead.notes || [];
          state.currentLead.notes.push(note);
        }
      })
      .addCase(addLeadNote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch leads stats
    builder
      .addCase(fetchLeadsStats.pending, (state) => {
        state.statsLoading = true;
        state.statsError = null;
      })
      .addCase(fetchLeadsStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchLeadsStats.rejected, (state, action) => {
        state.statsLoading = false;
        state.statsError = action.payload;
      });

    // Fetch pipeline overview
    builder
      .addCase(fetchPipelineOverview.pending, (state) => {
        state.pipelineLoading = true;
        state.pipelineError = null;
      })
      .addCase(fetchPipelineOverview.fulfilled, (state, action) => {
        state.pipelineLoading = false;
        state.pipelineOverview = action.payload;
      })
      .addCase(fetchPipelineOverview.rejected, (state, action) => {
        state.pipelineLoading = false;
        state.pipelineError = action.payload;
      });

    // Fetch performance metrics
    builder
      .addCase(fetchPerformanceMetrics.pending, (state) => {
        state.performanceLoading = true;
        state.performanceError = null;
      })
      .addCase(fetchPerformanceMetrics.fulfilled, (state, action) => {
        state.performanceLoading = false;
        state.performanceMetrics = action.payload;
      })
      .addCase(fetchPerformanceMetrics.rejected, (state, action) => {
        state.performanceLoading = false;
        state.performanceError = action.payload;
      });

    // Fetch source analysis
    builder
      .addCase(fetchSourceAnalysis.pending, (state) => {
        state.sourceLoading = true;
        state.sourceError = null;
      })
      .addCase(fetchSourceAnalysis.fulfilled, (state, action) => {
        state.sourceLoading = false;
        state.sourceAnalysis = action.payload;
      })
      .addCase(fetchSourceAnalysis.rejected, (state, action) => {
        state.sourceLoading = false;
        state.sourceError = action.payload;
      });

    // Fetch follow-up leads
    builder
      .addCase(fetchFollowUpLeads.pending, (state) => {
        state.followUpLoading = true;
        state.followUpError = null;
      })
      .addCase(fetchFollowUpLeads.fulfilled, (state, action) => {
        state.followUpLoading = false;
        state.followUpLeads = action.payload;
      })
      .addCase(fetchFollowUpLeads.rejected, (state, action) => {
        state.followUpLoading = false;
        state.followUpError = action.payload;
      });

    // Fetch overdue leads
    builder
      .addCase(fetchOverdueLeads.pending, (state) => {
        state.overdueLoading = true;
        state.overdueError = null;
      })
      .addCase(fetchOverdueLeads.fulfilled, (state, action) => {
        state.overdueLoading = false;
        state.overdueLeads = action.payload;
      })
      .addCase(fetchOverdueLeads.rejected, (state, action) => {
        state.overdueLoading = false;
        state.overdueError = action.payload;
      });
  },
});

export const {
  setFilters,
  clearFilters,
  setSorting,
  setPagination,
  setCurrentLead,
  clearCurrentLead,
  clearError,
  clearAllErrors,
} = leadsSlice.actions;

export default leadsSlice.reducer;
