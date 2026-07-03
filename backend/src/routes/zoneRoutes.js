const express = require('express');
const { listZones, createZone, updateZone, deleteZone } = require('../controllers/zoneController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, listZones);
router.post('/', protect, authorize('admin'), createZone);
router.put('/:id', protect, authorize('admin'), updateZone);
router.delete('/:id', protect, authorize('admin'), deleteZone);

module.exports = router;
