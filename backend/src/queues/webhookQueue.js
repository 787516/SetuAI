const { Queue } = require("bullmq");
const redis = require("redis");

/**
 * Webhook Queue Configuration
 * Manages async delivery of webhooks for alerts
 */

const createRedisConnection = () => {
  return redis.createClient({
    host: process.env.REDIS_HOST || "localhost",
    port: process.env.REDIS_PORT || 6379,
    legacyMode: false,
  });
};

const webhookQueue = new Queue("webhook-delivery", {
  connection: createRedisConnection(),
  defaultJobOptions: {
    attempts: 3, // Retry 3 times for webhooks
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: {
      age: 86400, // Remove completed jobs after 24 hours
    },
  },
});

/**
 * Add webhook delivery job to queue
 * @param {Object} alert - Alert object to send via webhook
 * @returns {Promise<Object>} Queue job object
 */
const addWebhookToQueue = async (alert) => {
  try {
    const job = await webhookQueue.add(
      "send-webhook",
      {
        alertId: alert._id,
        deviceId: alert.deviceId,
        ruleTriggered: alert.ruleTriggered,
        message: alert.message,
        timestamp: Date.now(),
      },
      {
        jobId: `webhook-${alert._id}`,
        priority: 5,
      },
    );
    return job;
  } catch (error) {
    console.error("Error adding webhook to queue:", error);
    throw error;
  }
};

/**
 * Get webhook queue statistics
 * @returns {Promise<Object>} Queue stats
 */
const getWebhookQueueStats = async () => {
  try {
    const counts = await webhookQueue.getJobCounts(
      "active",
      "completed",
      "failed",
      "delayed",
      "waiting",
    );
    return counts;
  } catch (error) {
    console.error("Error getting webhook queue stats:", error);
    throw error;
  }
};

module.exports = {
  webhookQueue,
  addWebhookToQueue,
  getWebhookQueueStats,
};
