const Order = require('../models/Order');
const User = require('../models/User');
const TrackingHistory = require('../models/TrackingHistory');
const { calculateCharge } = require('../services/rateEngine');
const { findNearestAvailableAgent } = require('../services/assignmentService');
const { logStatusChange } = require('../services/trackingService');
const generateOrderNumber = require('../utils/generateOrderNumber');

const VALID_TRANSITIONS = {
  Placed: ['Picked Up', 'Failed'],
  'Picked Up': ['In Transit', 'Failed'],
  'In Transit': ['Out for Delivery', 'Failed'],
  'Out for Delivery': ['Delivered', 'Failed'],
  Delivered: [],
  Failed: ['Placed'], // reschedule effectively re-opens the flow
};

// POST /api/orders/quote  - preview charge before order is confirmed
const getQuote = async (req, res, next) => {
  try {
    const { pickupArea, dropArea, dimensions, actualWeight, orderType, paymentType } = req.body;
    const result = await calculateCharge({ pickupArea, dropArea, dimensions, actualWeight, orderType, paymentType });
    res.json(result);
  } catch (err) {
    next(err);
  }
};

// POST /api/orders  - create order (customer for self, or admin on behalf of a customer)
const createOrder = async (req, res, next) => {
  try {
    const {
      customerId, // required if admin is creating on behalf of a customer
      pickupAddress,
      dropAddress,
      dimensions,
      actualWeight,
      orderType,
      paymentType,
    } = req.body;

    let customer;
    if (req.user.role === 'admin' && customerId) {
      customer = await User.findOne({ _id: customerId, role: 'customer' });
      if (!customer) return res.status(404).json({ message: 'Customer not found' });
    } else {
      customer = req.user;
    }

    const quote = await calculateCharge({
      pickupArea: pickupAddress.area,
      dropArea: dropAddress.area,
      dimensions,
      actualWeight,
      orderType,
      paymentType,
    });

    const orderNumber = await generateOrderNumber();

    const order = await Order.create({
      orderNumber,
      customer: customer._id,
      createdByAdmin: req.user.role === 'admin' ? req.user._id : undefined,
      pickupAddress,
      dropAddress,
      pickupZone: quote.pickupZone._id,
      dropZone: quote.dropZone._id,
      dimensions,
      actualWeight,
      volumetricWeight: quote.volumetricWeight,
      billableWeight: quote.billableWeight,
      orderType,
      paymentType,
      charge: quote.charge,
      status: 'Placed',
    });

    await logStatusChange({
      order,
      status: 'Placed',
      actor: req.user,
      notes: req.user.role === 'admin' ? 'Order created by admin on behalf of customer' : 'Order placed by customer',
      customerEmail: customer.email,
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders - role-scoped list with filters (admin: status/zone/agent filters)
const listOrders = async (req, res, next) => {
  try {
    const { status, zone, agent, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === 'customer') filter.customer = req.user._id;
    if (req.user.role === 'agent') filter.assignedAgent = req.user._id;

    if (status) filter.status = status;
    if (zone) filter.$or = [{ pickupZone: zone }, { dropZone: zone }];
    if (agent && req.user.role === 'admin') filter.assignedAgent = agent;

    const orders = await Order.find(filter)
      .populate('customer', 'name email phone')
      .populate('assignedAgent', 'name email phone')
      .populate('pickupZone dropZone', 'name')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Order.countDocuments(filter);
    res.json({ orders, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id - detail + full tracking timeline
const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('assignedAgent', 'name email phone')
      .populate('pickupZone dropZone', 'name');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Access control: customers/agents can only view their own orders
    if (req.user.role === 'customer' && String(order.customer._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }
    if (req.user.role === 'agent' && String(order.assignedAgent?._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    const history = await TrackingHistory.find({ order: order._id }).sort('timestamp');
    res.json({ order, history });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/assign  (admin) - body: { agentId } for manual, or { auto: true }
const assignAgent = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('customer', 'email');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    let agent;
    if (req.body.auto) {
      agent = await findNearestAvailableAgent(order.dropZone);
      if (!agent) return res.status(409).json({ message: 'No available agents in the drop zone' });
    } else {
      agent = await User.findOne({ _id: req.body.agentId, role: 'agent' });
      if (!agent) return res.status(404).json({ message: 'Agent not found' });
    }

    // free up previous agent if reassigning
    if (order.assignedAgent && String(order.assignedAgent) !== String(agent._id)) {
      await User.findByIdAndUpdate(order.assignedAgent, { agentStatus: 'available' });
    }

    order.assignedAgent = agent._id;
    await order.save();
    await User.findByIdAndUpdate(agent._id, { agentStatus: 'busy' });

    await logStatusChange({
      order,
      status: order.status,
      actor: req.user,
      notes: `Agent ${agent.name} assigned (${req.body.auto ? 'auto' : 'manual'})`,
      customerEmail: null, // assignment itself isn't a customer-facing status email
    });

    res.json({ order, agent: agent.toSafeObject() });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/status  (agent, or admin override) - body: { status, notes }
const updateStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const order = await Order.findById(req.params.id).populate('customer', 'email');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (req.user.role === 'agent') {
      if (String(order.assignedAgent) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You are not assigned to this order' });
      }
      const allowed = VALID_TRANSITIONS[order.status] || [];
      if (!allowed.includes(status)) {
        return res.status(400).json({ message: `Cannot move from '${order.status}' to '${status}'` });
      }
    }
    // admin bypasses transition rules entirely (handled by /override) - this route
    // is agent-first, but admin can also use it for normal forward progress.

    order.status = status;
    if (status === 'Failed') order.failureReason = notes || 'Not specified';
    await order.save();

    if (status === 'Delivered' || status === 'Picked Up') {
      await User.findByIdAndUpdate(order.assignedAgent, { agentStatus: 'available' });
    }

    await logStatusChange({
      order,
      status,
      actor: req.user,
      notes,
      customerEmail: order.customer.email,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/reschedule  (customer) - after a Failed delivery
const reschedule = async (req, res, next) => {
  try {
    const { newDate } = req.body;
    const order = await Order.findById(req.params.id).populate('customer', 'email');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (String(order.customer._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (order.status !== 'Failed') {
      return res.status(400).json({ message: 'Only failed deliveries can be rescheduled' });
    }

    order.previousAgent = order.assignedAgent;
    order.rescheduledDate = newDate;
    order.isRescheduled = true;
    order.status = 'Placed';

    // Reassign agent for the new attempt
    const newAgent = await findNearestAvailableAgent(order.dropZone);
    order.assignedAgent = newAgent ? newAgent._id : null;
    await order.save();
    if (newAgent) await User.findByIdAndUpdate(newAgent._id, { agentStatus: 'busy' });

    await logStatusChange({
      order,
      status: 'Placed',
      actor: req.user,
      notes: `Rescheduled by customer for ${newDate}. ${newAgent ? `Reassigned to agent ${newAgent.name}` : 'No agent available yet'}`,
      customerEmail: order.customer.email,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/override  (admin) - force-set any status, bypassing transition rules
const overrideStatus = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const order = await Order.findById(req.params.id).populate('customer', 'email');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.status = status;
    order.manuallyOverridden = true;
    await order.save();

    await logStatusChange({
      order,
      status,
      actor: req.user,
      notes: `Admin override: ${notes || 'no reason given'}`,
      customerEmail: order.customer.email,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getQuote,
  createOrder,
  listOrders,
  getOrder,
  assignAgent,
  updateStatus,
  reschedule,
  overrideStatus,
};
