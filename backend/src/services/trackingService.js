const TrackingHistory = require('../models/TrackingHistory');
const { sendStatusEmail } = require('../utils/sendEmail');

/**
 * Writes an immutable tracking record and (best-effort) sends the
 * customer a status-change email. Call this any time order.status changes -
 * never mutate an existing history row.
 */
const logStatusChange = async ({ order, status, actor, notes, customerEmail }) => {
  await TrackingHistory.create({
    order: order._id,
    status,
    actor: { id: actor._id, role: actor.role, name: actor.name },
    notes,
  });

  if (customerEmail) {
    // Fire-and-forget; failures are logged, never block the request
    sendStatusEmail(order, customerEmail).catch(() => {});
  }
};

module.exports = { logStatusChange };
