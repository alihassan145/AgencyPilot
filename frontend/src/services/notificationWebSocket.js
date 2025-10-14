import { store } from "../store";
import { fetchNotifications } from "../store/notificationsSlice";

class NotificationWebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.isConnected = false;
    this.listeners = new Set();
  }

  connect(userId, userRole) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      // Use environment variable for WebSocket URL or fallback to current host
      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      // Resolve WebSocket host from environment (Vite) with safe fallbacks
      const wsHost =
        (typeof import.meta !== "undefined" &&
          import.meta.env &&
          import.meta.env.VITE_WS_HOST &&
          import.meta.env.VITE_WS_HOST) ||
        (typeof process !== "undefined" &&
          process.env &&
          process.env.REACT_APP_WS_HOST &&
          process.env.REACT_APP_WS_HOST) ||
        window.location.host;
      const wsUrl = `${wsProtocol}//${wsHost}/ws/notifications?userId=${userId}&role=${userRole}`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log("Notification WebSocket connected");
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Send authentication message
        this.send({
          type: "auth",
          userId,
          userRole,
          timestamp: new Date().toISOString(),
        });
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          console.error("Error parsing WebSocket message:", error);
        }
      };

      this.ws.onclose = () => {
        console.log("Notification WebSocket disconnected");
        this.isConnected = false;
        this.attemptReconnect(userId, userRole);
      };

      this.ws.onerror = (error) => {
        console.error("Notification WebSocket error:", error);
        this.isConnected = false;
      };
    } catch (error) {
      console.error("Error connecting to notification WebSocket:", error);
      this.attemptReconnect(userId, userRole);
    }
  }

  handleMessage(data) {
    switch (data.type) {
      case "notification":
        // New notification received
        this.notifyListeners("newNotification", data.notification);
        // Refresh notifications in store
        store.dispatch(fetchNotifications());
        break;

      case "notificationUpdate":
        // Notification updated (e.g., marked as read)
        this.notifyListeners("notificationUpdate", data.notification);
        store.dispatch(fetchNotifications());
        break;

      case "notificationDelete":
        // Notification deleted
        this.notifyListeners("notificationDelete", data.notificationId);
        store.dispatch(fetchNotifications());
        break;

      case "ping":
        // Respond to server ping to keep connection alive
        this.send({ type: "pong", timestamp: new Date().toISOString() });
        break;

      default:
        console.log("Unknown WebSocket message type:", data.type);
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  attemptReconnect(userId, userRole) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay =
        this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

      console.log(
        `Attempting to reconnect WebSocket in ${delay}ms (attempt ${this.reconnectAttempts})`
      );

      setTimeout(() => {
        this.connect(userId, userRole);
      }, delay);
    } else {
      console.error("Max WebSocket reconnection attempts reached");
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
    this.listeners.clear();
  }

  // Event listener system for components to subscribe to real-time updates
  addListener(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(event, data) {
    this.listeners.forEach((callback) => {
      try {
        callback(event, data);
      } catch (error) {
        console.error("Error in notification listener:", error);
      }
    });
  }

  // Check connection status
  isConnectedToServer() {
    return this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

// Export singleton instance
export const notificationWebSocket = new NotificationWebSocketService();
export default notificationWebSocket;
