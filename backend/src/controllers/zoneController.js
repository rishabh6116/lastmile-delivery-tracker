const Zone = require('../models/Zone');

// GET /api/zones (any authenticated user - needed for order form dropdowns)
const listZones = async (req, res, next) => {
  try {
    const zones = await Zone.find().sort('name');
    res.json({ zones });
  } catch (err) {
    next(err);
  }
};

// POST /api/zones (admin)
const createZone = async (req, res, next) => {
  try {
    const { name, areas = [] } = req.body;
    const zone = await Zone.create({ name, areas: areas.map((a) => a.toLowerCase().trim()) });
    res.status(201).json({ zone });
  } catch (err) {
    next(err);
  }
};

// PUT /api/zones/:id (admin) - update name / areas (add or replace)
const updateZone = async (req, res, next) => {
  try {
    const { name, areas, isActive } = req.body;
    const update = {};
    if (name) update.name = name;
    if (areas) update.areas = areas.map((a) => a.toLowerCase().trim());
    if (isActive !== undefined) update.isActive = isActive;
    const zone = await Zone.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!zone) return res.status(404).json({ message: 'Zone not found' });
    res.json({ zone });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/zones/:id (admin)
const deleteZone = async (req, res, next) => {
  try {
    await Zone.findByIdAndDelete(req.params.id);
    res.json({ message: 'Zone deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listZones, createZone, updateZone, deleteZone };
