const { Queue } = require("bullmq");

const connection = {
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
};

const eventQueue = new Queue("event-processing", {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Remove completed jobs after 1 hour
    },
    removeOnFail: {
      age: 86400, // Remove failed jobs after 24 hours
    },
  },
});

/**
 * Add event to queue for processing
 * @param {Object} event
 * @returns {Promise<Object>}
 */
const addEventToQueue = async (event) => {
  try {
    console.log("Adding event to queue:", event);

    const job = await eventQueue.add("process-event", event, {
      jobId: `event-${event.deviceId}-${event.timestamp}`,
      priority: 10,
    });

    console.log(`Event queued successfully: ${job.id}`);

    return job;
  } catch (error) {
    console.error("Error adding event to queue:", error);
    throw error;
  }
};

/**
 * Get queue statistics
 * @returns {Promise<Object>}
 */
const getEventQueueStats = async () => {
  try {
    const counts = await eventQueue.getJobCounts(
      "active",
      "completed",
      "failed",
      "delayed",
      "waiting",
    );

    return counts;
  } catch (error) {
    console.error("Error getting queue stats:", error);
    throw error;
  }
};

/**
 * Gracefully close queue
 */
const closeEventQueue = async () => {
  try {
    await eventQueue.close();
    console.log("Event queue closed");
  } catch (error) {
    console.error("Error closing queue:", error);
  }
};

module.exports = {
  eventQueue,
  addEventToQueue,
  getEventQueueStats,
  closeEventQueue,
};
