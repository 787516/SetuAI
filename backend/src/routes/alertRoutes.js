const express = require("express");
const router = express.Router();
const {
  getAlerts,
  getAlertById,
  getAlertsByDevice,
  resolveAlert,
  getAlertStats,
} = require("../controllers/alertController");

/**
 * Alert Routes
 * Handles all alert-related endpoints
 */

// GET /api/alerts - Get all alerts with optional filters
router.get("/", getAlerts);

// GET /api/alerts/stats/summary - Get alert statistics
router.get("/stats/summary", getAlertStats);

// GET /api/alerts/:id - Get specific alert
router.get("/:id", getAlertById);

// GET /api/alerts/device/:deviceId - Get alerts for a device
router.get("/device/:deviceId", getAlertsByDevice);

// PUT /api/alerts/:id/resolve - Mark alert as resolved
router.put("/:id/resolve", resolveAlert);

module.exports = router;
