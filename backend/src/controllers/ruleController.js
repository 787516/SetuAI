const Rule = require("../models/Rule");

/**
 * Rule Controller
 * Handles CRUD operations for processing rules
 */

/**
 * POST /api/rules
 * Create a new rule
 */
const createRule = async (req, res, next) => {
  try {
    const {
      name,
      ruleType,
      threshold,
      consecutiveReadings,
      timeWindow,
      description,
    } = req.body;

    // Validate required fields
    if (!name || !ruleType) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: name, ruleType",
      });
    }

    // Validate rule type
    const validTypes = ["temperature", "vibration", "heartbeat"];
    if (!validTypes.includes(ruleType)) {
      return res.status(400).json({
        success: false,
        error: `Invalid rule type. Must be one of: ${validTypes.join(", ")}`,
      });
    }

    // Create rule
    const rule = new Rule({
      name,
      ruleType,
      threshold,
      consecutiveReadings: consecutiveReadings || 1,
      timeWindow: timeWindow || 10,
      description,
      isActive: true,
    });

    await rule.save();

    console.log(`✓ Rule created: ${rule._id}`);

    return res.status(201).json({
      success: true,
      message: "Rule created successfully",
      data: rule,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/rules
 * Get all rules
 */
const getRules = async (req, res, next) => {
  try {
    const { ruleType, isActive } = req.query;

    // Build filter
    const filter = {};
    if (ruleType) filter.ruleType = ruleType;
    if (isActive !== undefined) filter.isActive = isActive === "true";

    const rules = await Rule.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: rules,
      count: rules.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/rules/:id
 * Get a specific rule
 */
const getRuleById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const rule = await Rule.findById(id);

    if (!rule) {
      return res.status(404).json({
        success: false,
        error: "Rule not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: rule,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/rules/:id
 * Update a rule
 */
const updateRule = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      threshold,
      consecutiveReadings,
      timeWindow,
      isActive,
      description,
    } = req.body;

    const rule = await Rule.findById(id);

    if (!rule) {
      return res.status(404).json({
        success: false,
        error: "Rule not found",
      });
    }

    // Update fields
    if (name) rule.name = name;
    if (threshold !== undefined) rule.threshold = threshold;
    if (consecutiveReadings) rule.consecutiveReadings = consecutiveReadings;
    if (timeWindow) rule.timeWindow = timeWindow;
    if (isActive !== undefined) rule.isActive = isActive;
    if (description) rule.description = description;

    await rule.save();

    console.log(`✓ Rule updated: ${rule._id}`);

    return res.status(200).json({
      success: true,
      message: "Rule updated successfully",
      data: rule,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/rules/:id
 * Delete a rule
 */
const deleteRule = async (req, res, next) => {
  try {
    const { id } = req.params;

    const rule = await Rule.findByIdAndDelete(id);

    if (!rule) {
      return res.status(404).json({
        success: false,
        error: "Rule not found",
      });
    }

    console.log(`✓ Rule deleted: ${id}`);

    return res.status(200).json({
      success: true,
      message: "Rule deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRule,
  getRules,
  getRuleById,
  updateRule,
  deleteRule,
};
