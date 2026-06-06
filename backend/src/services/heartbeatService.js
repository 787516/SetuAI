const { getRedisClient } = require("../config/redis");
const Rule = require("../models/Rule");
const Alert = require("../models/Alert");
const { getDeviceState } = require("./stateManager");

const HEARTBEAT_CHECK_INTERVAL = 10000; // Check every 10 seconds
const DEFAULT_HEARTBEAT_TIMEOUT = 30; // 30 seconds default timeout

let heartbeatCheckInterval = null;

/**
 * Check if device is offline
 * @param {string} deviceId - Device ID
 * @returns {Promise<boolean>} True if device is offline
 */
const isDeviceOffline = async (deviceId) => {
  try {
    const state = await getDeviceState(deviceId);

    if (!state || state.lastHeartbeat === 0) {
      return true; // No heartbeat received yet
    }

    const now = Date.now() / 1000;
    const timeSinceLastHeartbeat = now - state.lastHeartbeat;

    return timeSinceLastHeartbeat > DEFAULT_HEARTBEAT_TIMEOUT;
  } catch (error) {
    console.error(
      `Error checking device offline status for ${deviceId}:`,
      error,
    );
    return false;
  }
};

/**
 * Get all tracked devices
 * @returns {Promise<Array>} Array of device IDs
 */
const getAllTrackedDevices = async () => {
  try {
    const redis = getRedisClient();

    const keys = await redis.keys("device:*");

    if (!keys || !Array.isArray(keys)) {
      return [];
    }

    return keys.map((key) => key.replace("device:", ""));
  } catch (error) {
    console.error("Error getting tracked devices:", error);
    return [];
  }
};
/**
 * Check for offline devices and trigger alerts
 * This should be called periodically
 * @returns {Promise<Array>} Array of offline devices
 */
const checkOfflineDevices = async () => {
  try {
    const devices = await getAllTrackedDevices();
    const offlineDevices = [];

    // Get heartbeat rules
    const heartbeatRules = await Rule.find({
      isActive: true,
      ruleType: "heartbeat",
    });

    if (heartbeatRules.length === 0) {
      return offlineDevices;
    }

    // Check each device
    for (const deviceId of devices) {
      const isOffline = await isDeviceOffline(deviceId);

      if (isOffline) {
        offlineDevices.push(deviceId);

        // Check if alert already exists for this device
        const existingAlert = await Alert.findOne({
          deviceId,
          ruleTriggered: "Heartbeat Offline",
          isResolved: false,
        });

        // Only create alert if one doesn't already exist
        if (!existingAlert) {
          const rule = heartbeatRules[0];
          const alert = new Alert({
            deviceId,
            ruleTriggered: rule.name,
            ruleType: "heartbeat",
            message: `Device ${deviceId} has been offline for more than ${DEFAULT_HEARTBEAT_TIMEOUT} seconds`,
            severity: "high",
          });

          await alert.save();
          console.log(`Offline alert created for device ${deviceId}`);
        }
      }
    }

    return offlineDevices;
  } catch (error) {
    console.error("Error checking offline devices:", error);
    return [];
  }
};

/**
 * Start periodic heartbeat check service
 */
const startHeartbeatService = () => {
  if (heartbeatCheckInterval) {
    console.log("Heartbeat service is already running");
    return;
  }

  heartbeatCheckInterval = setInterval(async () => {
    try {
      const offlineDevices = await checkOfflineDevices();
      if (offlineDevices.length > 0) {
        console.log(
          `Heartbeat check: ${offlineDevices.length} offline device(s) detected`,
        );
      }
    } catch (error) {
      console.error("Error in heartbeat check interval:", error);
    }
  }, HEARTBEAT_CHECK_INTERVAL);

  console.log("Heartbeat service started");
};

/**
 * Stop heartbeat check service
 */
const stopHeartbeatService = () => {
  if (heartbeatCheckInterval) {
    clearInterval(heartbeatCheckInterval);
    heartbeatCheckInterval = null;
    console.log("Heartbeat service stopped");
  }
};

/**
 * Resolve offline alert when device comes back online
 * @param {string} deviceId - Device ID
 * @returns {Promise<boolean>} Success status
 */
const resolveOfflineAlert = async (deviceId) => {
  try {
    await Alert.updateOne(
      {
        deviceId,
        ruleTriggered: "Heartbeat Offline",
        isResolved: false,
      },
      {
        isResolved: true,
      },
    );
    console.log(`Offline alert resolved for device ${deviceId}`);
    return true;
  } catch (error) {
    console.error(`Error resolving offline alert for ${deviceId}:`, error);
    return false;
  }
};

module.exports = {
  startHeartbeatService,
  stopHeartbeatService,
  isDeviceOffline,
  checkOfflineDevices,
  resolveOfflineAlert,
};
