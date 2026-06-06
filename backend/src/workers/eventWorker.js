const { Worker } = require("bullmq");
const Event = require("../models/Event");
const Alert = require("../models/Alert");
const { updateDeviceState } = require("../services/stateManager");
const { evaluateRules } = require("../services/ruleEngine");
const { isDuplicate } = require("../services/deduplicationService");
const { addWebhookToQueue } = require("../queues/webhookQueue");
const { broadcastAlert } = require("../socket/socket");

const DEBUG_FORCE_TEMPERATURE_ALERTS =
  process.env.DEBUG_FORCE_TEMPERATURE_ALERTS === "true";

let worker = null;

/**
 * Initialize and start the event worker
 */
const startEventWorker = () => {
  worker = new Worker(
    "event-processing",
    async (job) => {
      console.log("Worker received job:", job.id);
      try {
        const event = job.data;
        console.log(
          `Processing event: ${event.deviceId} - ${event.type} = ${event.value}`,
        );

        // Step 1: Check for duplicates
        const duplicate = await isDuplicate(event.deviceId, event.timestamp);
        if (duplicate) {
          console.log(
            `Skipped duplicate event: ${event.deviceId} ${event.timestamp}`,
          );

          // Mark event as duplicate in DB
          await Event.updateOne(
            { deviceId: event.deviceId, timestamp: event.timestamp },
            { isDuplicate: true },
          );

          return { skipped: true, reason: "duplicate" };
        }

        // Step 2: Check for out-of-order events
        const existingEvent = await Event.findOne({
          deviceId: event.deviceId,
          timestamp: { $gt: event.timestamp },
        });

        if (existingEvent) {
          console.log(`Out-of-order event detected: ${event.deviceId}`);
          event.isLateEvent = true;
        }

        // Step 3: Mark event as processed
        await Event.updateOne(
          { deviceId: event.deviceId, timestamp: event.timestamp },
          {
            isProcessed: true,
            isLateEvent: event.isLateEvent,
          },
        );

        // Step 4: Update device state
        const updatedState = await updateDeviceState(
          event.deviceId,
          event.value,
          event.timestamp,
          event.type,
        );
        console.log(`Device state updated: ${event.deviceId}`);

        // Step 5: Evaluate rules
        let triggeredRules = [];
        if (DEBUG_FORCE_TEMPERATURE_ALERTS && event.type === "temperature") {
          triggeredRules = [
            {
              name: "DEBUG FORCE TEMPERATURE ALERT",
              ruleType: event.type,
            },
          ];
          console.log(
            `Debug alert mode active: forcing temperature alert for ${event.deviceId}`,
          );
        } else {
          triggeredRules = await evaluateRules(event.deviceId, event.type);
        }

        console.log(
          `Rule evaluation complete for ${event.deviceId} (${event.type}) - triggered: ${triggeredRules.length}`,
        );

        // Step 6: Create alerts for triggered rules
        const createdAlerts = [];
        for (const rule of triggeredRules) {
          const alert = new Alert({
            deviceId: event.deviceId,
            ruleTriggered: rule.name,
            ruleType: rule.ruleType,
            message: `${rule.name}: Device ${event.deviceId} triggered alert (value: ${event.value})`,
            severity: "high",
            eventValue: event.value,
          });

          await alert.save();
          createdAlerts.push(alert);
          console.log(`Alert created: ${alert._id} (${rule.name})`);

          // Step 7: Queue webhook for alert
          await addWebhookToQueue(alert);
          console.log(`Webhook queued for alert: ${alert._id}`);

          // Step 8: Notify connected clients immediately
          try {
            broadcastAlert(alert);
            console.log(`Alert broadcasted immediately: ${alert._id}`);
          } catch (broadcastError) {
            console.error(
              `Failed to broadcast alert immediately: ${alert._id}`,
              broadcastError,
            );
          }
        }

        return {
          success: true,
          eventId: event.deviceId,
          stateUpdated: true,
          alertsCreated: createdAlerts.length,
          alerts: createdAlerts.map((a) => ({
            id: a._id,
            message: a.message,
          })),
        };
      } catch (error) {
        console.error("Error processing event:", error);
        throw error; // Rethrow to let BullMQ handle retry
      }
    },
    {
      connection: {
        host: process.env.REDIS_HOST || "localhost",
        port: Number(process.env.REDIS_PORT) || 6379,
        maxRetriesPerRequest: null,
      },
      concurrency: 5,
    },
  );

  // Log worker events
  worker.on("completed", (job) => {
    console.log(`✓ Event processing completed: ${job.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(`Event processing failed: ${job.id} - ${err.message}`);
  });

  worker.on("error", (err) => {
    console.error("Worker error:", err);
  });

  console.log("✓ Event worker started");
};

/**
 * Stop the event worker
 */
const stopEventWorker = async () => {
  if (worker) {
    await worker.close();
    console.log("✓ Event worker stopped");
  }
};

module.exports = {
  startEventWorker,
  stopEventWorker,
};
