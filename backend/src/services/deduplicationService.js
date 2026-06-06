const { getRedisClient } = require("../config/redis");

/**
 * Deduplication Service
 * Prevents processing of duplicate events using Redis SETNX
 */

const DUPLICATE_KEY_TTL = 3600; // 1 hour

/**
 * Check if event is duplicate and mark it as processed
 * @param {string} deviceId - Device ID
 * @param {number} timestamp - Event timestamp
 * @returns {Promise<boolean>} True if duplicate, false if first occurrence
 */
const isDuplicate = async (deviceId, timestamp) => {
  try {
    const redis = getRedisClient();

    // Create unique key combining deviceId and timestamp
    const key = `event:${deviceId}:${timestamp}`;

    // SETNX returns 1 if key was set (first occurrence), 0 if it already existed (duplicate)
    const result = await redis.setNX(key, "1");

    if (result === 1) {
      // First occurrence - set TTL to prevent memory leaks
      await redis.expire(key, DUPLICATE_KEY_TTL);
      return false;
    }

    // This is a duplicate
    return true;
  } catch (error) {
    console.error("Error checking duplicate event:", error);
    // On error, allow event processing to continue (fail-safe)
    return false;
  }
};

/**
 * Clear duplicate key (useful for testing)
 * @param {string} deviceId - Device ID
 * @param {number} timestamp - Event timestamp
 * @returns {Promise<boolean>} Success status
 */
const clearDuplicateKey = async (deviceId, timestamp) => {
  try {
    const redis = getRedisClient();
    const key = `event:${deviceId}:${timestamp}`;
    await redis.del(key);
    return true;
  } catch (error) {
    console.error("Error clearing duplicate key:", error);
    return false;
  }
};

module.exports = {
  isDuplicate,
  clearDuplicateKey,
};
