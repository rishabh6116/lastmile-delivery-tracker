const express = require('express');
const { listAgents, updateOwnStatus, myAssignedOrders } = require('../controllers/agentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, authorize('admin'), listAgents);
router.patch('/me/status', protect, authorize('agent'), updateOwnStatus);
router.get('/me/orders', protect, authorize('agent'), myAssignedOrders);

module.exports = router;
