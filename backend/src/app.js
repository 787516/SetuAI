const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/errorHandler");
const eventRoutes = require("./routes/eventRoutes");
const ruleRoutes = require("./routes/ruleRoutes");
const alertRoutes = require("./routes/alertRoutes");

/**
 * Express Application Setup
 * Configures routes, middleware, and error handling
 */

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Edge Event Processing Engine is running",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/events", eventRoutes);
app.use("/api/rules", ruleRoutes);
app.use("/api/alerts", alertRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
