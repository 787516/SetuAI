require("dotenv").config();
const axios = require("axios");

/**
 * Event Simulator
 * Generates synthetic IoT events for testing and demonstration
 * Simulates realistic scenarios including:
 * - Temperature events
 * - Vibration spike events
 * - Heartbeat events
 * - Duplicate events
 * - Out-of-order events
 * - Delayed events
 */

const API_URL = process.env.API_URL || "http://localhost:5000/api";
const EVENT_COUNT = process.env.EVENT_COUNT || 1000;
const BATCH_SIZE = process.env.BATCH_SIZE || 10;
const DELAY_BETWEEN_BATCHES = process.env.DELAY_BETWEEN_BATCHES || 100; // ms
console.log("Using API URL:", API_URL);
// Simulated device IDs
const DEVICES = [
  "sensor-123",
  "sensor-456",
  "sensor-789",
  "device-A1",
  "device-B2",
  "device-C3",
];

/**
 * Generate a random temperature value
 * Normal range: 20-30°C, Spike range: 70+°C
 */
const generateTemperature = () => {
  const random = Math.random();

  if (random > 0.95) {
    // 5% chance of high temperature
    return 70 + Math.random() * 20;
  }

  // Normal temperature
  return 20 + Math.random() * 10;
};

/**
 * Generate a random vibration value
 * Normal range: 0-5, Spike range: 20+
 */
const generateVibration = () => {
  const random = Math.random();

  if (random > 0.9) {
    // 10% chance of vibration spike
    return 20 + Math.random() * 30;
  }

  // Normal vibration
  return Math.random() * 5;
};

/**
 * Generate a single event
 */
const generateEvent = () => {
  const deviceId = DEVICES[Math.floor(Math.random() * DEVICES.length)];
  const eventType = ["temperature", "vibration", "heartbeat"][
    Math.floor(Math.random() * 3)
  ];

  let value = 0;
  if (eventType === "temperature") {
    value = generateTemperature();
  } else if (eventType === "vibration") {
    value = generateVibration();
  } else {
    value = 1; // Heartbeat is just a ping
  }

  const timestamp = Math.floor(Date.now() / 1000);

  return {
    deviceId,
    type: eventType,
    value: parseFloat(value.toFixed(2)),
    timestamp,
  };
};

/**
 * Generate duplicate event
 */
const generateDuplicateEvent = (baseEvent) => {
  return {
    ...baseEvent,
    timestamp: baseEvent.timestamp, // Same timestamp makes it duplicate
  };
};

/**
 * Generate out-of-order event
 */
const generateOutOfOrderEvent = (baseEvent) => {
  return {
    ...baseEvent,
    timestamp: baseEvent.timestamp - 10, // Earlier timestamp
  };
};

/**
 * Generate delayed event
 */
const generateDelayedEvent = (baseEvent) => {
  return {
    ...baseEvent,
    timestamp: baseEvent.timestamp - 60, // 60 seconds delayed
  };
};

/**
 * Send event to API
 */
const sendEvent = async (event) => {
  try {
    await axios.post(`${API_URL}/events`, event, {
      timeout: 5000,
    });
    return true;
  } catch (error) {
    console.error("Failed to send event:");
    console.error("Message:", error.message);

    if (error.response) {
      console.error("Status:", error.response.status);
      console.error("Data:", error.response.data);
    }

    if (error.code) {
      console.error("Code:", error.code);
    }
    return false;
  }
};

/**
 * Send batch of events
 */
const sendEventBatch = async (events) => {
  const results = await Promise.all(events.map((event) => sendEvent(event)));

  const successful = results.filter((r) => r).length;
  const failed = results.length - successful;

  return { successful, failed };
};

/**
 * Run the simulator
 */
const runSimulator = async () => {
  console.log(`\n╔════════════════════════════════════════════════╗`);
  console.log(`║  IoT Event Simulator                           ║`);
  console.log(`║  Generating ${EVENT_COUNT} events...`);
  console.log(`╚════════════════════════════════════════════════╝\n`);

  let totalSent = 0;
  let totalFailed = 0;
  let duplicatesGenerated = 0;
  let outOfOrderGenerated = 0;
  let delayedGenerated = 0;

  const startTime = Date.now();

  // Generate and send events in batches
  for (let i = 0; i < EVENT_COUNT; i += BATCH_SIZE) {
    const batchEvents = [];
    const batchSize = Math.min(BATCH_SIZE, EVENT_COUNT - i);

    for (let j = 0; j < batchSize; j++) {
      const baseEvent = generateEvent();

      // Add some realistic scenarios
      const scenario = Math.random();

      if (scenario < 0.05) {
        // 5% duplicate events
        batchEvents.push(generateDuplicateEvent(baseEvent));
        duplicatesGenerated++;
      } else if (scenario < 0.1) {
        // 5% out-of-order events
        batchEvents.push(generateOutOfOrderEvent(baseEvent));
        outOfOrderGenerated++;
      } else if (scenario < 0.15) {
        // 5% delayed events
        batchEvents.push(generateDelayedEvent(baseEvent));
        delayedGenerated++;
      } else {
        // 85% normal events
        batchEvents.push(baseEvent);
      }
    }

    // Send batch
    const { successful, failed } = await sendEventBatch(batchEvents);
    totalSent += successful;
    totalFailed += failed;

    const progress = Math.min(i + BATCH_SIZE, EVENT_COUNT);
    const percentage = Math.round((progress / EVENT_COUNT) * 100);
    console.log(
      `Progress: ${progress}/${EVENT_COUNT} (${percentage}%) - Sent: ${successful}, Failed: ${failed}`,
    );

    // Delay between batches
    if (progress < EVENT_COUNT) {
      await new Promise((resolve) =>
        setTimeout(resolve, DELAY_BETWEEN_BATCHES),
      );
    }
  }

  const endTime = Date.now();
  const duration = (endTime - startTime) / 1000;
  const eventsPerSecond = Math.round(totalSent / duration);

  console.log(`\n╔════════════════════════════════════════════════╗`);
  console.log(`║  Simulation Complete                           ║`);
  console.log(`║  Total Sent: ${totalSent}`);
  console.log(`║  Failed: ${totalFailed}`);
  console.log(`║  Duration: ${duration.toFixed(2)}s`);
  console.log(`║  Throughput: ${eventsPerSecond} events/sec`);
  console.log(`║  Duplicates: ${duplicatesGenerated}`);
  console.log(`║  Out-of-order: ${outOfOrderGenerated}`);
  console.log(`║  Delayed: ${delayedGenerated}`);
  console.log(`╚════════════════════════════════════════════════╝\n`);

  process.exit(totalFailed > 0 ? 1 : 0);
};

// Run simulator
runSimulator().catch((error) => {
  console.error("Simulator error:", error);
  process.exit(1);
});
