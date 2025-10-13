import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../api/client";

export const fetchNotifications = createAsyncThunk(
  "notifications/fetchAll",
  async (params = {}) => {
    const queryParams = new URLSearchParams({
      limit: params.limit || 50,
      page: params.page || 1,
      ...params,
    });
    const { data } = await api.get(`/notifications?${queryParams}`);
    return data || { items: [], pagination: {} };
  }
);

export const markAllRead = createAsyncThunk(
  "notifications/markRead",
  async () => {
    await api.post("/notifications/mark-read");
    return true;
  }
);

export const markSingleRead = createAsyncThunk(
  "notifications/markSingleRead",
  async (notificationId) => {
    await api.post(`/notifications/${notificationId}/mark-read`);
    return notificationId;
  }
);

export const createNotification = createAsyncThunk(
  "notifications/create",
  async (notificationData) => {
    const { data } = await api.post("/notifications", notificationData);
    return data;
  }
);

export const updateNotification = createAsyncThunk(
  "notifications/update",
  async ({ id, ...updateData }) => {
    const { data } = await api.put(`/notifications/${id}`, updateData);
    return data;
  }
);

export const deleteNotification = createAsyncThunk(
  "notifications/delete",
  async (notificationId) => {
    await api.delete(`/notifications/${notificationId}`);
    return notificationId;
  }
);

export const exportNotifications = createAsyncThunk(
  "notifications/export",
  async () => {
    const response = await api.get("/notifications/export", {
      responseType: "blob",
    });
    return response.data;
  }
);

const notificationsSlice = createSlice({
  name: "notifications",
  initialState: {
    items: [],
    loading: false,
    error: null,
    exporting: false,
    pagination: { page: 1, limit: 50, total: 0, pages: 0 },
    lastFetch: null,
    unreadCount: 0,
  },
  reducers: {
    // Add real-time notification
    addRealTimeNotification: (state, action) => {
      state.items.unshift(action.payload);
      if (!action.payload.read) {
        state.unreadCount += 1;
      }
    },
    // Update notification in real-time
    updateRealTimeNotification: (state, action) => {
      const index = state.items.findIndex((n) => n._id === action.payload._id);
      if (index !== -1) {
        const wasUnread = !state.items[index].read;
        const isUnread = !action.payload.read;
        state.items[index] = action.payload;

        // Update unread count
        if (wasUnread && !isUnread) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        } else if (!wasUnread && isUnread) {
          state.unreadCount += 1;
        }
      }
    },
    // Remove notification in real-time
    removeRealTimeNotification: (state, action) => {
      const index = state.items.findIndex((n) => n._id === action.payload);
      if (index !== -1) {
        if (!state.items[index].read) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
        state.items.splice(index, 1);
      }
    },
    // Clear error
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items || action.payload;
        state.pagination = action.payload.pagination || state.pagination;
        state.lastFetch = Date.now();
        state.unreadCount = (action.payload.items || action.payload).filter(
          (n) => !n.read
        ).length;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error?.message || "Failed";
      })
      .addCase(markAllRead.fulfilled, (state) => {
        state.items = state.items.map((n) => ({ ...n, read: true }));
        state.unreadCount = 0;
      })
      .addCase(markSingleRead.fulfilled, (state, action) => {
        state.items = state.items.map((n) =>
          n._id === action.payload ? { ...n, read: true } : n
        );
      })
      .addCase(createNotification.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateNotification.fulfilled, (state, action) => {
        state.items = state.items.map((n) =>
          n._id === action.payload._id ? action.payload : n
        );
      })
      .addCase(deleteNotification.fulfilled, (state, action) => {
        state.items = state.items.filter((n) => n._id !== action.payload);
      })
      .addCase(exportNotifications.pending, (state) => {
        state.exporting = true;
      })
      .addCase(exportNotifications.fulfilled, (state) => {
        state.exporting = false;
      })
      .addCase(exportNotifications.rejected, (state, action) => {
        state.exporting = false;
        state.error = action.error?.message || "Export failed";
      });
  },
});

export default notificationsSlice.reducer;
