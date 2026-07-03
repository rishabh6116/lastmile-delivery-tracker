const express = require('express');
const { listRateCards, upsertRateCard, upsertCodSurcharge } = require('../controllers/rateCardController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, listRateCards);
router.post('/', protect, authorize('admin'), upsertRateCard);
router.post('/cod-surcharge', protect, authorize('admin'), upsertCodSurcharge);

module.exports = router;
