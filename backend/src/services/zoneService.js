const Zone = require('../models/Zone');

// Detects which zone an address belongs to by matching its `area`
// (pincode or locality string) against each zone's `areas` array.
// Case-insensitive, trimmed match.
const detectZone = async (areaRaw) => {
  const area = String(areaRaw).trim().toLowerCase();
  const zone = await Zone.findOne({ areas: area, isActive: true });
  if (!zone) {
    const err = new Error(`No zone configured for area "${areaRaw}". Ask admin to map this area to a zone.`);
    err.statusCode = 400;
    throw err;
  }
  return zone;
};

module.exports = { detectZone };
