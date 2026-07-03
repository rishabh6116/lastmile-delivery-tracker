const express = require('express');
const {
  getQuote,
  createOrder,
  listOrders,
  getOrder,
  assignAgent,
  updateStatus,
  reschedule,
  overrideStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/quote', protect, authorize('customer', 'admin'), getQuote);
router.post('/', protect, authorize('customer', 'admin'), createOrder);
router.get('/', protect, listOrders); // scoped per-role inside controller
router.get('/:id', protect, getOrder);
router.patch('/:id/assign', protect, authorize('admin'), assignAgent);
router.patch('/:id/status', protect, authorize('agent', 'admin'), updateStatus);
router.patch('/:id/reschedule', protect, authorize('customer'), reschedule);
router.patch('/:id/override', protect, authorize('admin'), overrideStatus);

module.exports = router;
