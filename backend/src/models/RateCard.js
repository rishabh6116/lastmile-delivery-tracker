const mongoose = require('mongoose');

// Rate cards are fully admin-configurable, no hardcoded pricing.
// One document per (orderType, rateType) combination.
// rateType: 'intra' = pickup & drop zone are the same; 'inter' = different zones.
const rateCardSchema = new mongoose.Schema(
  {
    orderType: { type: String, enum: ['B2B', 'B2C'], required: true },
    rateType: { type: String, enum: ['intra', 'inter'], required: true },
    baseCharge: { type: Number, required: true, default: 0 }, // flat charge per order
    ratePerKg: { type: Number, required: true }, // charged against billable weight
    minWeight: { type: Number, default: 0.5 }, // minimum billable weight (kg), optional floor
  },
  { timestamps: true }
);

rateCardSchema.index({ orderType: 1, rateType: 1 }, { unique: true });

module.exports = mongoose.model('RateCard', rateCardSchema);
