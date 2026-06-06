const { Worker } = require("bullmq");
const redis = require("redis");
const Alert = require("../models/Alert");
const { sendWebhook } = require("../services/webhookService");

const createRedisConnection = () => {
  return redis.createClient({
    host: process.env.REDIS_HOST || "localhost",
    port: process.env.REDIS_PORT || 6379,
    legacyMode: false,
  });
};

let worker = null;

/**
 * Initialize and start the webhook worker
 */
const startWebhookWorker = () => {
  worker = new Worker(
    "webhook-delivery",
    async (job) => {
      try {
        const { alertId, deviceId, ruleTriggered, message } = job.data;

        console.log(`Processing webhook: ${alertId}`);

        // Retrieve alert details
        const alert = await Alert.findById(alertId);
        if (!alert) {
          console.warn(`Alert not found: ${alertId}`);
          return { skipped: true, reason: "alert_not_found" };
        }

        // Send webhook
        const result = await sendWebhook({
          alertId: alertId.toString(),
          deviceId: alert.deviceId,
          ruleTriggered: alert.ruleTriggered,
          message: alert.message,
          severity: alert.severity,
          eventValue: alert.eventValue,
        });

        if (result.success) {
          // Mark webhook as sent
          alert.webhookSent = true;
          await alert.save();

          console.log(`✓ Webhook sent successfully: ${alertId}`);
          return {
            success: true,
            alertId,
            statusCode: result.statusCode,
          };
        } else {
          // Webhook failed - BullMQ will retry based on job options
          console.warn(
            `Webhook delivery failed (attempt ${job.attemptsMade + 1}/3): ${alertId}`,
          );
          throw new Error(`Webhook delivery failed: ${result.error}`);
        }
      } catch (error) {
        console.error(`Error processing webhook job:`, error.message);
        throw error; // Rethrow to trigger retry
      }
    },
    {
      connection: createRedisConnection(),
      concurrency: 3, // Process up to 3 webhooks in parallel
    },
  );

  // Log worker events
  worker.on("completed", (job) => {
    console.log(`✓ Webhook delivery completed: ${job.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(
      `Webhook delivery failed permanently: ${job.id} - ${err.message}`,
    );
  });

  worker.on("error", (err) => {
    console.error("Webhook worker error:", err);
  });

  console.log("Webhook worker started");
};

/**
 * Stop the webhook worker
 */
const stopWebhookWorker = async () => {
  if (worker) {
    await worker.close();
    console.log("✓ Webhook worker stopped");
  }
};

module.exports = {
  startWebhookWorker,
  stopWebhookWorker,
};
