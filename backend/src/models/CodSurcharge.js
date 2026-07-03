const mongoose = require('mongoose');

// COD surcharge, configurable per order type (B2B / B2C).
// Kept as its own small collection so admin can edit independently of rate cards.
const codSurchargeSchema = new mongoose.Schema(
  {
    orderType: { type: String, enum: ['B2B', 'B2C'], required: true, unique: true },
    flatAmount: { type: Number, default: 0 },
    percentOfCharge: { type: Number, default: 0 }, // optional: % of base charge, added on top of flatAmount
  },
  { timestamps: true }
);

module.exports = mongoose.model('CodSurcharge', codSurchargeSchema);
