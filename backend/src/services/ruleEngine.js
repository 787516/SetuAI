const Rule = require("../models/Rule");
const { getDeviceState } = require("./stateManager");

/**
 * Rule Engine Service
 * Evaluates rules against device state and event data
 */

/**
 * Evaluate temperature rule
 * Check if temperature > threshold for N consecutive readings
 * @param {Object} state - Device state
 * @param {Object} rule - Rule to evaluate
 * @returns {boolean} True if rule condition is met
 */
const evaluateTemperatureRule = (state, rule) => {
  if (!state || !state.lastReadings || state.lastReadings.length === 0) {
    return false;
  }

  // Get temperature readings from the time window
  const now = Date.now() / 1000;
  const windowStart = now - rule.timeWindow;

  const recentReadings = state.lastReadings.filter((reading) => {
    return reading.type === "temperature" && reading.timestamp >= windowStart;
  });

  if (recentReadings.length > 0) {
    console.log(
      `Temperature rule check: ${recentReadings.length} recent readings, threshold=${rule.threshold}, consecutive=${rule.consecutiveReadings}`,
    );
  }

  // Check if we have enough consecutive readings above threshold
  let consecutiveCount = 0;
  for (const reading of recentReadings) {
    if (reading.value > rule.threshold) {
      consecutiveCount++;
    } else {
      consecutiveCount = 0; // Reset on non-match
    }

    if (consecutiveCount >= rule.consecutiveReadings) {
      return true;
    }
  }

  return false;
};

/**
 * Evaluate vibration spike rule
 * Check for 3 spikes within time window
 * @param {Object} state - Device state
 * @param {Object} rule - Rule to evaluate
 * @returns {boolean} True if rule condition is met
 */
const evaluateVibrationRule = (state, rule) => {
  if (!state || !state.lastReadings || state.lastReadings.length === 0) {
    return false;
  }

  // Get vibration readings from the time window
  const now = Date.now() / 1000;
  const windowStart = now - rule.timeWindow;

  const recentReadings = state.lastReadings.filter((reading) => {
    return reading.type === "vibration" && reading.timestamp >= windowStart;
  });

  // Count spikes (vibration value > threshold)
  const spikeCount = recentReadings.filter(
    (r) => r.value > rule.threshold,
  ).length;

  return spikeCount >= rule.consecutiveReadings;
};

/**
 * Evaluate heartbeat rule
 * Check if no heartbeat received within time window
 * @param {Object} state - Device state
 * @param {Object} rule - Rule to evaluate
 * @returns {boolean} True if rule condition is met (no heartbeat)
 */
const evaluateHeartbeatRule = (state, rule) => {
  if (!state) {
    return false;
  }

  const now = Date.now() / 1000;
  const timeSinceLastHeartbeat = now - state.lastHeartbeat;

  // Rule triggered if heartbeat hasn't been received within time window (default 30 seconds)
  return timeSinceLastHeartbeat > (rule.timeWindow || 30);
};

/**
 * Evaluate all active rules for a device
 * @param {string} deviceId - Device ID
 * @param {string} eventType - Type of event that triggered evaluation
 * @returns {Promise<Array>} Array of triggered rules
 */
const evaluateRules = async (deviceId, eventType) => {
  try {
    // Get active rules that match event type
    const rules = await Rule.find({
      isActive: true,
      ruleType: eventType,
    });

    if (rules.length === 0) {
      console.log(`No active rules found for event type: ${eventType}`);
      return [];
    }

    // Get current device state
    const state = await getDeviceState(deviceId);
    if (!state) {
      console.log(`No device state available for ${deviceId}`);
    }

    // Evaluate each rule
    const triggeredRules = [];
    for (const rule of rules) {
      let isTriggered = false;

      if (rule.ruleType === "temperature") {
        isTriggered = evaluateTemperatureRule(state, rule);
      } else if (rule.ruleType === "vibration") {
        isTriggered = evaluateVibrationRule(state, rule);
      } else if (rule.ruleType === "heartbeat") {
        isTriggered = evaluateHeartbeatRule(state, rule);
      }

      if (isTriggered) {
        triggeredRules.push(rule);
      }
    }

    return triggeredRules;
  } catch (error) {
    console.error(`Error evaluating rules for device ${deviceId}:`, error);
    throw error;
  }
};

module.exports = {
  evaluateRules,
  evaluateTemperatureRule,
  evaluateVibrationRule,
  evaluateHeartbeatRule,
};
