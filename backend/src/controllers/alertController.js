const Alert = require('../models/Alert');

/**
 * Alert Controller
 * Handles alert retrieval and management
 */

/**
 * GET /api/alerts
 * Retrieve alerts with optional filtering
 */
const getAlerts = async (req, res, next) => {
  try {
    const { deviceId, ruleTriggered, isResolved, limit = 100, skip = 0 } = req.query;
    
    // Build filter
    const filter = {};
    if (deviceId) filter.deviceId = deviceId;
    if (ruleTriggered) filter.ruleTriggered = ruleTriggered;
    if (isResolved !== undefined) filter.isResolved = isResolved === 'true';
    
    // Query with pagination
    const alerts = await Alert.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();
    
    // Get total count
    const total = await Alert.countDocuments(filter);
    
    return res.status(200).json({
      success: true,
      data: alerts,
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
 * GET /api/alerts/:id
 * Get a specific alert
 */
const getAlertById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const alert = await Alert.findById(id);
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        error: 'Alert not found',
      });
    }
    
    return res.status(200).json({
      success: true,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/alerts/device/:deviceId
 * Get alerts for a specific device
 */
const getAlertsByDevice = async (req, res, next) => {
  try {
    const { deviceId } = req.params;
    const { limit = 50, skip = 0 } = req.query;
    
    const alerts = await Alert.find({ deviceId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .lean();
    
    const total = await Alert.countDocuments({ deviceId });
    
    return res.status(200).json({
      success: true,
      data: alerts,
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

/**
 * PUT /api/alerts/:id/resolve
 * Mark an alert as resolved
 */
const resolveAlert = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const alert = await Alert.findByIdAndUpdate(
      id,
      { isResolved: true },
      { new: true }
    );
    
    if (!alert) {
      return res.status(404).json({
        success: false,
        error: 'Alert not found',
      });
    }
    
    console.log(`✓ Alert resolved: ${id}`);
    
    return res.status(200).json({
      success: true,
      message: 'Alert resolved successfully',
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/alerts/stats/summary
 * Get alert statistics
 */
const getAlertStats = async (req, res, next) => {
  try {
    const [total, resolved, unresolved, byRuleType, bySeverity] = await Promise.all([
      Alert.countDocuments({}),
      Alert.countDocuments({ isResolved: true }),
      Alert.countDocuments({ isResolved: false }),
      Alert.aggregate([
        { $group: { _id: '$ruleType', count: { $sum: 1 } } },
      ]),
      Alert.aggregate([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
    ]);
    
    return res.status(200).json({
      success: true,
      data: {
        total,
        resolved,
        unresolved,
        byRuleType,
        bySeverity,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAlerts,
  getAlertById,
  getAlertsByDevice,
  resolveAlert,
  getAlertStats,
};
