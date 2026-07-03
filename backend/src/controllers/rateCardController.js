const RateCard = require('../models/RateCard');
const CodSurcharge = require('../models/CodSurcharge');

// GET /api/rate-cards
const listRateCards = async (req, res, next) => {
  try {
    const rateCards = await RateCard.find();
    const codSurcharges = await CodSurcharge.find();
    res.json({ rateCards, codSurcharges });
  } catch (err) {
    next(err);
  }
};

// POST /api/rate-cards (admin) - upsert by (orderType, rateType)
const upsertRateCard = async (req, res, next) => {
  try {
    const { orderType, rateType, baseCharge, ratePerKg, minWeight } = req.body;
    const rateCard = await RateCard.findOneAndUpdate(
      { orderType, rateType },
      { baseCharge, ratePerKg, minWeight },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ rateCard });
  } catch (err) {
    next(err);
  }
};

// POST /api/rate-cards/cod-surcharge (admin) - upsert by orderType
const upsertCodSurcharge = async (req, res, next) => {
  try {
    const { orderType, flatAmount, percentOfCharge } = req.body;
    const cod = await CodSurcharge.findOneAndUpdate(
      { orderType },
      { flatAmount, percentOfCharge },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ codSurcharge: cod });
  } catch (err) {
    next(err);
  }
};

module.exports = { listRateCards, upsertRateCard, upsertCodSurcharge };
