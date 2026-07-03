const Order = require('../models/Order');

// Generates a human-friendly, sequential-per-day order number: LM-YYYYMMDD-0001
const generateOrderNumber = async () => {
  const today = new Date();
  const datePart = today.toISOString().slice(0, 10).replace(/-/g, '');
  const start = new Date(today.setHours(0, 0, 0, 0));
  const end = new Date(today.setHours(23, 59, 59, 999));
  const countToday = await Order.countDocuments({ createdAt: { $gte: start, $lte: end } });
  const seq = String(countToday + 1).padStart(4, '0');
  return `LM-${datePart}-${seq}`;
};

module.exports = generateOrderNumber;
