const mongoose = require("mongoose");

/**
 * Rule Model
 * Represents processing rules that trigger alerts
 */

const ruleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      description: "Human-readable rule name",
    },
    ruleType: {
      type: String,
      required: true,
      enum: ["temperature", "vibration", "heartbeat"],
      index: true,
      description:
        "Type of rule: temperature threshold, vibration spike, or heartbeat offline",
    },
    threshold: {
      type: Number,
      description: "Threshold value for temperature or vibration rules",
    },
    consecutiveReadings: {
      type: Number,
      default: 1,
      description: "Number of consecutive readings required to trigger alert",
    },
    timeWindow: {
      type: Number,
      default: 10,
      description: "Time window in seconds for evaluating consecutive readings",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
      description: "Whether this rule is currently active",
    },
    description: {
      type: String,
      description: "Additional description of the rule",
    },
    createdBy: {
      type: String,
      default: "system",
      description: "User or system that created this rule",
    },
  },
  {
    timestamps: true,
    description: "Stores rules that are evaluated against events",
  },
);

const Rule = mongoose.model("Rule", ruleSchema);

module.exports = Rule;
