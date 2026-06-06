const express = require("express");
const router = express.Router();
const {
  createEvent,
  getEvents,
  getEventById,
  getEventsByDevice,
} = require("../controllers/eventController");

/**
 * Event Routes
 * Handles all event-related endpoints
 */

// POST /api/events - Create new event
router.post("/", createEvent);

// GET /api/events - Get all events with optional filters
router.get("/", getEvents);

// GET /api/events/:id - Get specific event
router.get("/:id", getEventById);

// GET /api/events/device/:deviceId - Get all events for a device
router.get("/device/:deviceId", getEventsByDevice);

module.exports = router;
