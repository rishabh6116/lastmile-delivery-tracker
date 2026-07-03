const User = require('../models/User');
const Order = require('../models/Order');

// GET /api/agents (admin) - list all agents, optionally filter by zone/status
const listAgents = async (req, res, next) => {
  try {
    const { zone, status } = req.query;
    const filter = { role: 'agent' };
    if (zone) filter.zone = zone;
    if (status) filter.agentStatus = status;
    const agents = await User.find(filter).populate('zone', 'name').select('-password');
    res.json({ agents });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/agents/me/status (agent) - toggle own availability
const updateOwnStatus = async (req, res, next) => {
  try {
    const { agentStatus, currentLocation } = req.body;
    const update = {};
    if (agentStatus) update.agentStatus = agentStatus;
    if (currentLocation) update.currentLocation = currentLocation;
    const agent = await User.findByIdAndUpdate(req.user._id, update, { new: true }).select('-password');
    res.json({ agent });
  } catch (err) {
    next(err);
  }
};

// GET /api/agents/me/orders (agent) - orders currently assigned to me
const myAssignedOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ assignedAgent: req.user._id })
      .populate('customer', 'name phone')
      .populate('pickupZone dropZone', 'name')
      .sort('-createdAt');
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

module.exports = { listAgents, updateOwnStatus, myAssignedOrders };
