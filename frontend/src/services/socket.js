import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;

/**
 * Initialize Socket.IO connection
 */
export const initSocket = () => {
  if (socket && socket.connected) {
    return socket;
  }

  socket = io(SOCKET_URL, {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  socket.on("connect", () => {
    console.log("✓ Connected to server");
  });

  socket.on("disconnect", () => {
    console.log("Disconnected from server");
  });

  socket.on("error", (error) => {
    console.error("Socket error:", error);
  });

  return socket;
};

/**
 * Get Socket.IO instance
 */
export const getSocket = () => {
  if (!socket) {
    return initSocket();
  }
  return socket;
};

/**
 * Subscribe to device events
 */
export const subscribeToDevice = (deviceId) => {
  const socket = getSocket();
  socket.emit("subscribe_device", deviceId);
};

/**
 * Unsubscribe from device events
 */
export const unsubscribeFromDevice = (deviceId) => {
  const socket = getSocket();
  socket.emit("unsubscribe_device", deviceId);
};

/**
 * Listen for new events
 */
export const onEventReceived = (callback) => {
  const socket = getSocket();
  socket.on("event_received", callback);
};

/**
 * Listen for device-specific events
 */
export const onDeviceEvent = (callback) => {
  const socket = getSocket();
  socket.on("device_event", callback);
};

/**
 * Listen for new alerts
 */
export const onAlertCreated = (callback) => {
  const socket = getSocket();
  socket.on("alert_created", callback);
};

/**
 * Listen for device-specific alerts
 */
export const onDeviceAlert = (callback) => {
  const socket = getSocket();
  socket.on("device_alert", callback);
};

/**
 * Remove event listener
 */
export const offEvent = (event, callback) => {
  const socket = getSocket();
  socket.off(event, callback);
};

/**
 * Disconnect socket
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
