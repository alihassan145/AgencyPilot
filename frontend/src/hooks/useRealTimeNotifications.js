import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { notificationWebSocket } from "../services/notificationWebSocket";

export function useRealTimeNotifications() {
  const { user } = useAuth();
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [lastNotification, setLastNotification] = useState(null);

  // Connect to WebSocket when user is available
  useEffect(() => {
    if (user?.id && user?.role) {
      setConnectionStatus("connecting");
      notificationWebSocket.connect(user.id, user.role);

      // Check connection status periodically
      const statusInterval = setInterval(() => {
        const isConnected = notificationWebSocket.isConnectedToServer();
        setConnectionStatus(isConnected ? "connected" : "disconnected");
      }, 5000);

      return () => {
        clearInterval(statusInterval);
      };
    }
  }, [user?.id, user?.role]);

  // Set up event listeners for real-time updates
  useEffect(() => {
    const handleNotificationEvent = (event, data) => {
      switch (event) {
        case "newNotification":
          setLastNotification(data);
          // Show browser notification if permission granted
          showBrowserNotification(data);
          break;
        case "notificationUpdate":
          // Handle notification updates (e.g., marked as read)
          break;
        case "notificationDelete":
          // Handle notification deletions
          break;
        default:
          break;
      }
    };

    const removeListener = notificationWebSocket.addListener(
      handleNotificationEvent
    );

    return removeListener;
  }, []);

  // Disconnect when component unmounts or user logs out
  useEffect(() => {
    return () => {
      if (!user) {
        notificationWebSocket.disconnect();
      }
    };
  }, [user]);

  // Show browser notification
  const showBrowserNotification = useCallback((notification) => {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(notification.title || "New Notification", {
          body: notification.message || "You have a new notification",
          icon: "/favicon.ico",
          tag: notification.id || "notification",
          requireInteraction: false,
          silent: false,
        });
      } catch (error) {
        console.error("Error showing browser notification:", error);
      }
    }
  }, []);

  // Request browser notification permission
  const requestNotificationPermission = useCallback(async () => {
    if ("Notification" in window) {
      try {
        const permission = await Notification.requestPermission();
        return permission === "granted";
      } catch (error) {
        console.error("Error requesting notification permission:", error);
        return false;
      }
    }
    return false;
  }, []);

  // Send a message through WebSocket
  const sendMessage = useCallback((message) => {
    notificationWebSocket.send(message);
  }, []);

  return {
    connectionStatus,
    lastNotification,
    isConnected: connectionStatus === "connected",
    requestNotificationPermission,
    sendMessage,
  };
}

export default useRealTimeNotifications;
