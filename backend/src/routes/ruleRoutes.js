const express = require('express');
const router = express.Router();
const {
  createRule,
  getRules,
  getRuleById,
  updateRule,
  deleteRule,
} = require('../controllers/ruleController');

/**
 * Rule Routes
 * Handles all rule-related endpoints
 */

// POST /api/rules - Create new rule
router.post('/', createRule);

// GET /api/rules - Get all rules with optional filters
router.get('/', getRules);

// GET /api/rules/:id - Get specific rule
router.get('/:id', getRuleById);

// PUT /api/rules/:id - Update rule
router.put('/:id', updateRule);

// DELETE /api/rules/:id - Delete rule
router.delete('/:id', deleteRule);

module.exports = router;
