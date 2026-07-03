const mongoose = require('mongoose');

// A Zone groups a set of areas (pincodes / locality names).
// Admin assigns areas to zones; order creation looks up an address's
// area/pincode against this map to detect which zone it falls in.
const zoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true }, // e.g. "Zone A - South Delhi"
    areas: [{ type: String, trim: true, lowercase: true }], // pincodes or locality names mapped to this zone
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Zone', zoneSchema);
