// Seeds baseline data: an admin account, two zones, rate cards for
// B2B/B2C x intra/inter, and COD surcharges. Run with: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Zone = require('../models/Zone');
const RateCard = require('../models/RateCard');
const CodSurcharge = require('../models/CodSurcharge');

const run = async () => {
  await connectDB();

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const admin = await User.findOneAndUpdate(
    { email: 'admin@lastmile.com' },
    { name: 'Admin', email: 'admin@lastmile.com', password: adminPasswordHash, role: 'admin' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log('Admin ready:', admin.email, '(password: admin123)');

  const zoneA = await Zone.findOneAndUpdate(
    { name: 'Zone A' },
    { name: 'Zone A', areas: ['110001', '110002', 'connaught place'] },
    { upsert: true, new: true }
  );
  const zoneB = await Zone.findOneAndUpdate(
    { name: 'Zone B' },
    { name: 'Zone B', areas: ['400001', '400002', 'colaba'] },
    { upsert: true, new: true }
  );
  console.log('Zones ready:', zoneA.name, zoneB.name);

  const rateCards = [
    { orderType: 'B2C', rateType: 'intra', baseCharge: 20, ratePerKg: 15, minWeight: 0.5 },
    { orderType: 'B2C', rateType: 'inter', baseCharge: 30, ratePerKg: 25, minWeight: 0.5 },
    { orderType: 'B2B', rateType: 'intra', baseCharge: 15, ratePerKg: 12, minWeight: 1 },
    { orderType: 'B2B', rateType: 'inter', baseCharge: 25, ratePerKg: 20, minWeight: 1 },
  ];
  for (const rc of rateCards) {
    await RateCard.findOneAndUpdate({ orderType: rc.orderType, rateType: rc.rateType }, rc, { upsert: true });
  }
  console.log('Rate cards ready');

  const codSurcharges = [
    { orderType: 'B2C', flatAmount: 10, percentOfCharge: 2 },
    { orderType: 'B2B', flatAmount: 20, percentOfCharge: 1 },
  ];
  for (const cs of codSurcharges) {
    await CodSurcharge.findOneAndUpdate({ orderType: cs.orderType }, cs, { upsert: true });
  }
  console.log('COD surcharges ready');

  const agentPasswordHash = await bcrypt.hash('agent123', 10);
  await User.findOneAndUpdate(
    { email: 'agent1@lastmile.com' },
    { name: 'Agent One', email: 'agent1@lastmile.com', password: agentPasswordHash, role: 'agent', zone: zoneA._id, agentStatus: 'available' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await User.findOneAndUpdate(
    { email: 'agent2@lastmile.com' },
    { name: 'Agent Two', email: 'agent2@lastmile.com', password: agentPasswordHash, role: 'agent', zone: zoneB._id, agentStatus: 'available' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log('Sample agents ready (agent1@lastmile.com / agent2@lastmile.com, password: agent123)');

  console.log('\nSeed complete. Try pickup area "110001" and drop area "400001" for an inter-zone order.');
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});