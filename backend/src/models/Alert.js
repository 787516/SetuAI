const mongoose = require("mongoose");

/**
 * Alert Model
 * Represents alerts triggered by rules
 */

const alertSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      index: true,
      description: "Device that triggered the alert",
    },
    ruleTriggered: {
      type: String,
      required: true,
      index: true,
      description: "Name of the rule that triggered this alert",
    },
    ruleType: {
      type: String,
      enum: ["temperature", "vibration", "heartbeat"],
      description: "Type of rule that triggered the alert",
    },
    message: {
      type: String,
      required: true,
      description: "Human-readable alert message",
    },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
      description: "Severity level of the alert",
    },
    eventValue: {
      type: Number,
      description: "The event value that triggered the alert",
    },
    isResolved: {
      type: Boolean,
      default: false,
      index: true,
      description: "Whether the alert has been resolved",
    },
    webhookSent: {
      type: Boolean,
      default: false,
      description: "Whether webhook has been sent for this alert",
    },
  },
  {
    timestamps: true,
    description: "Stores alerts generated from rule evaluations",
  },
);

// Index for querying active alerts for a device
alertSchema.index({ deviceId: 1, isResolved: 1 });

const Alert = mongoose.model("Alert", alertSchema);

module.exports = Alert;
