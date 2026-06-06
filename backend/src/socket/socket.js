const socketIO = require("socket.io");

let io = null;

/**
 * Initialize Socket.IO server
 * @param {http.Server} server - HTTP server instance
 * @returns {SocketIO.Server} Socket.IO server
 */
const initSocketIO = (server) => {
  io = socketIO(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Connection event
  io.on("connection", (socket) => {
    console.log(`✓ Client connected: ${socket.id}`);

    // Disconnect event
    socket.on("disconnect", () => {
      console.log(`Client disconnected: ${socket.id}`);
    });

    // Subscribe to device events
    socket.on("subscribe_device", (deviceId) => {
      socket.join(`device:${deviceId}`);
      console.log(`Client subscribed to device: ${deviceId}`);
    });

    // Unsubscribe from device events
    socket.on("unsubscribe_device", (deviceId) => {
      socket.leave(`device:${deviceId}`);
      console.log(`Client unsubscribed from device: ${deviceId}`);
    });
  });

  return io;
};

/**
 * Broadcast new event to all connected clients
 * @param {Object} event - Event object
 */
const broadcastEvent = (event) => {
  if (!io) return;

  // Broadcast to all clients
  io.emit("event_received", {
    eventId: event._id,
    deviceId: event.deviceId,
    type: event.type,
    value: event.value,
    timestamp: event.timestamp,
  });

  // Broadcast to device-specific room
  io.to(`device:${event.deviceId}`).emit("device_event", {
    eventId: event._id,
    type: event.type,
    value: event.value,
    timestamp: event.timestamp,
  });

  console.log(`Event broadcasted: ${event.deviceId}`);
};

/**
 * Broadcast new alert to all connected clients
 * @param {Object} alert - Alert object
 */
const broadcastAlert = (alert) => {
  if (!io) return;

  // Broadcast to all clients
  io.emit("alert_created", {
    alertId: alert._id,
    deviceId: alert.deviceId,
    ruleTriggered: alert.ruleTriggered,
    message: alert.message,
    severity: alert.severity,
    timestamp: alert.createdAt,
  });

  // Broadcast to device-specific room
  io.to(`device:${alert.deviceId}`).emit("device_alert", {
    alertId: alert._id,
    ruleTriggered: alert.ruleTriggered,
    message: alert.message,
    severity: alert.severity,
    timestamp: alert.createdAt,
  });

  console.log(`Alert broadcasted: ${alert.deviceId}`);
};

/**
 * Get Socket.IO server instance
 * @returns {SocketIO.Server} Socket.IO server
 */
const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO not initialized");
  }
  return io;
};

module.exports = {
  initSocketIO,
  broadcastEvent,
  broadcastAlert,
  getIO,
};
