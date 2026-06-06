const { getRedisClient } = require("../config/redis");

/**
 * State Manager Service
 * Maintains per-device state in Redis for stateful processing
 */

const MAX_READINGS_STORED = 10;
const STATE_TTL = 86400 * 7; // 7 days

/**
 * Get device state from Redis
 * @param {string} deviceId - Device ID
 * @returns {Promise<Object>} Device state object
 */
const getDeviceState = async (deviceId) => {
  try {
    const redis = getRedisClient();
    const key = `device:${deviceId}`;

    const state = await redis.get(key);

    if (!state) {
      // Initialize new device state
      const newState = {
        lastReadings: [],
        average: 0,
        max: 0,
        min: 0,
        lastHeartbeat: 0,
        lastTimestamp: 0,
        eventCount: 0,
      };
      return newState;
    }

    return JSON.parse(state);
  } catch (error) {
    console.error(`Error getting device state for ${deviceId}:`, error);
    return null;
  }
};

/**
 * Update device state with new reading
 * @param {string} deviceId - Device ID
 * @param {number} value - New reading value
 * @param {number} timestamp - Event timestamp
 * @param {string} eventType - Type of event
 * @returns {Promise<Object>} Updated state
 */
const updateDeviceState = async (deviceId, value, timestamp, eventType) => {
  try {
    const redis = getRedisClient();
    const key = `device:${deviceId}`;

    let state = await getDeviceState(deviceId);

    // Update readings array (keep only last 10)
    state.lastReadings.push({
      value,
      timestamp,
      type: eventType,
    });

    if (state.lastReadings.length > MAX_READINGS_STORED) {
      state.lastReadings = state.lastReadings.slice(-MAX_READINGS_STORED);
    }

    // Update statistics
    if (state.lastReadings.length > 0) {
      const numericReadings = state.lastReadings.map((r) => r.value);
      state.average =
        numericReadings.reduce((a, b) => a + b, 0) / numericReadings.length;
      state.max = Math.max(...numericReadings);
      state.min = Math.min(...numericReadings);
    }

    // Update heartbeat and timestamp
    if (eventType === "heartbeat") {
      state.lastHeartbeat = timestamp;
    }
    state.lastTimestamp = timestamp;
    state.eventCount = (state.eventCount || 0) + 1;

    // Store in Redis
    await redis.setEx(key, STATE_TTL, JSON.stringify(state));

    return state;
  } catch (error) {
    console.error(`Error updating device state for ${deviceId}:`, error);
    throw error;
  }
};

/**
 * Get device reading history
 * @param {string} deviceId - Device ID
 * @param {number} count - Number of recent readings to retrieve
 * @returns {Promise<Array>} Array of readings
 */
const getDeviceReadings = async (deviceId, count = 10) => {
  try {
    const state = await getDeviceState(deviceId);
    if (!state || !state.lastReadings) {
      return [];
    }
    return state.lastReadings.slice(-count);
  } catch (error) {
    console.error(`Error getting device readings for ${deviceId}:`, error);
    return [];
  }
};

/**
 * Clear device state
 * @param {string} deviceId - Device ID
 * @returns {Promise<boolean>} Success status
 */
const clearDeviceState = async (deviceId) => {
  try {
    const redis = getRedisClient();
    const key = `device:${deviceId}`;
    await redis.del(key);
    return true;
  } catch (error) {
    console.error(`Error clearing device state for ${deviceId}:`, error);
    return false;
  }
};

module.exports = {
  getDeviceState,
  updateDeviceState,
  getDeviceReadings,
  clearDeviceState,
};
