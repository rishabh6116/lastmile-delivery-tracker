const jwt = require('jsonwebtoken');
const User = require('../models/User');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// POST /api/auth/register  (public - customers self-register; admin creates agent/admin accounts separately)
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'name, email, password are required' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    // Public registration is restricted to 'customer'. Agent/admin accounts
    // are created by an existing admin via POST /api/auth/create-staff.
    const user = await User.create({ name, email, password, phone, role: 'customer' });
    const token = signToken(user);
    res.status(201).json({ token, user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/create-staff  (admin only - create agent or admin accounts)
const createStaff = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, zone } = req.body;
    if (!['agent', 'admin'].includes(role)) {
      return res.status(400).json({ message: "role must be 'agent' or 'admin'" });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password, phone, role, zone: role === 'agent' ? zone : undefined });
    res.status(201).json({ user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = signToken(user);
    res.json({ token, user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const me = async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
};

module.exports = { register, login, me, createStaff };
