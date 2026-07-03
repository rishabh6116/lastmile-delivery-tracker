const express = require('express');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Simple endpoint the frontend can use to know valid enums without hardcoding them twice.
router.get('/enums', protect, (req, res) => {
  res.json({
    orderTypes: ['B2B', 'B2C'],
    paymentTypes: ['Prepaid', 'COD'],
    orderStatuses: ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed'],
    agentStatuses: ['available', 'busy', 'offline'],
  });
});

module.exports = router;
