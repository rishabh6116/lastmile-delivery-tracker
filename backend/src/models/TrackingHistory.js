const mongoose = require('mongoose');

// Immutable append-only log. Records are NEVER updated or deleted -
// every status change (including admin overrides) creates a new row.
// This is what powers the "full tracking timeline" the customer sees.
const trackingHistorySchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    status: { type: String, required: true },
    actor: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      role: { type: String, enum: ['customer', 'agent', 'admin', 'system'], required: true },
      name: { type: String },
    },
    notes: { type: String }, // e.g. failure reason, override justification, reschedule date
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// Enforce immutability at the application layer: no update/delete routes
// are exposed for this collection anywhere in the API.

module.exports = mongoose.model('TrackingHistory', trackingHistorySchema);
