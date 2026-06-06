const mongoose = require("mongoose");

/**
 * Event Model
 * Represents raw IoT device events
 */

const eventSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      index: true,
      description: "Unique identifier for the IoT device",
    },
    type: {
      type: String,
      required: true,
      enum: ["temperature", "vibration", "heartbeat"],
      index: true,
      description: "Type of event (temperature, vibration, heartbeat)",
    },
    value: {
      type: Number,
      required: true,
      description: "Numeric value of the event",
    },
    timestamp: {
      type: Number,
      required: true,
      index: true,
      description: "Unix timestamp when event occurred",
    },
    isProcessed: {
      type: Boolean,
      default: false,
      description: "Flag indicating if event has been processed by worker",
    },
    isDuplicate: {
      type: Boolean,
      default: false,
      description: "Flag indicating if event is a duplicate",
    },
    isLateEvent: {
      type: Boolean,
      default: false,
      description: "Flag indicating if event arrived out of order",
    },
  },
  {
    timestamps: true,
    description: "Stores raw IoT events for audit trail and replay",
  },
);

// Index for efficient querying of events by device and time range
eventSchema.index({ deviceId: 1, timestamp: -1 });

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
