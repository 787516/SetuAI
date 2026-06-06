const Event = require("../models/Event");
const { addEventToQueue } = require("../queues/eventQueue");

/**
 * Event Controller
 * Handles event ingestion and retrieval
 */

/**
 * POST /api/events
 * Ingest a new event
 */
const createEvent = async (req, res, next) => {
  try {
    const { deviceId, type, value, timestamp } = req.body;

   
    if (!deviceId || !type || value === undefined || !timestamp) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: deviceId, type, value, timestamp",
      });
    }

    // Validate event type
    const validTypes = ["temperature", "vibration", "heartbeat"];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: `Invalid event type. Must be one of: ${validTypes.join(", ")}`,
      });
    }

    // Save raw event to MongoDB
    const event = new Event({
      deviceId,
      type,
      value,
      timestamp,
    });

    await event.save();

    // Push to BullMQ queue for async processing
    // This returns immediately without waiting for processing
    const job = await addEventToQueue({
      deviceId,
      type,
      value,
      timestamp,
    });

    console.log(`✓ Event received and queued: ${event._id}`);

    return res.status(202).json({
      success: true,
      message: "Event queued successfully",
      eventId: event._id,
      jobId: job.id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events
 * Retrieve events with optional filtering
 */
const getEvents = async (req, res, next) => {
  try {
    const { deviceId, type, limit = 100, skip = 0 } = req.query;

    // Build query filter
    const filter = {};
    if (deviceId) filter.deviceId = deviceId;
    if (type) filter.type = type;

    // Query with pagination
    const events = await Event.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();

    // Get total count
    const total = await Event.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: events,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events/:id
 * Get a specific event by ID
 */
const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        error: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/events/device/:deviceId
 * Get all events for a specific device
 */
const getEventsByDevice = async (req, res, next) => {
  try {
    const { deviceId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const events = await Event.find({ deviceId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();

    const total = await Event.countDocuments({ deviceId });

    return res.status(200).json({
      success: true,
      data: events,
      deviceId,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  getEventsByDevice,
};
