require("dotenv").config();
const http = require("http");
const app = require("./app");
const { connectDB } = require("./config/db");
const { connectRedis } = require("./config/redis");
const {
  initSocketIO,
  broadcastEvent,
  broadcastAlert,
} = require("./socket/socket");
const { startEventWorker, stopEventWorker } = require("./workers/eventWorker");
const {
  startWebhookWorker,
  stopWebhookWorker,
} = require("./workers/webhookWorker");
const {
  startHeartbeatService,
  stopHeartbeatService,
} = require("./services/heartbeatService");
const Event = require("./models/Event");
const Alert = require("./models/Alert");

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
initSocketIO(server);

/**
 * Graceful shutdown handler
 */
const gracefulShutdown = async () => {
  console.log("\nShutting down gracefully...");

  try {
    await stopEventWorker();
    await stopWebhookWorker();
    stopHeartbeatService();

    server.close(() => {
      console.log("✓ Server closed");
      process.exit(0);
    });
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
};

/**
 * Setup change streams for real-time updates
 * Watches for new events and alerts to broadcast via Socket.IO
 */
const setupChangeStreams = async () => {
  try {
    const eventStream = Event.watch([{ $match: { operationType: "insert" } }]);

    eventStream.on("change", (change) => {
      const event = change.fullDocument;
      broadcastEvent(event);
    });

    eventStream.on("error", (error) => {
      console.warn("Event Change Stream disabled:", error.message);
    });

    const alertStream = Alert.watch([{ $match: { operationType: "insert" } }]);

    alertStream.on("change", (change) => {
      const alert = change.fullDocument;
      broadcastAlert(alert);
    });

    alertStream.on("error", (error) => {
      console.warn("Alert Change Stream disabled:", error.message);
    });

    console.log("✓ Change streams initialized");
  } catch (error) {
    console.warn("Change streams not available:", error.message);
  }
};
/**
 * Start the server
 */
const startServer = async () => {
  try {
    // Connect to databases
    console.log("Connecting to MongoDB...");
    await connectDB();

    console.log("Connecting to Redis...");
    await connectRedis();

    // Start workers
    console.log("Starting event worker...");
    startEventWorker();

    console.log("Starting webhook worker...");
    startWebhookWorker();

    console.log("Starting heartbeat service...");
    startHeartbeatService();

    // Setup real-time features
    await setupChangeStreams();

    // Start HTTP server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API: http://localhost:${PORT}/api`);
      console.log(`WebSocket: ws://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Handle signals for graceful shutdown
process.on("SIGINT", gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

// Start the server
startServer();
