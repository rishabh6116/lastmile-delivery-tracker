const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    line: { type: String, required: true },
    area: { type: String, required: true, trim: true, lowercase: true }, // pincode or locality, used for zone lookup
    city: { type: String },
    state: { type: String },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true }, // human-friendly ID, e.g. LM-20260702-0001
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set if admin created on behalf of customer

    pickupAddress: { type: addressSchema, required: true },
    dropAddress: { type: addressSchema, required: true },
    pickupZone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
    dropZone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },

    dimensions: {
      length: { type: Number, required: true }, // cm
      breadth: { type: Number, required: true },
      height: { type: Number, required: true },
    },
    actualWeight: { type: Number, required: true }, // kg
    volumetricWeight: { type: Number, required: true }, // computed: L*B*H / 5000
    billableWeight: { type: Number, required: true }, // max(actual, volumetric)

    orderType: { type: String, enum: ['B2B', 'B2C'], required: true },
    paymentType: { type: String, enum: ['Prepaid', 'COD'], required: true },

    charge: {
      rateType: { type: String, enum: ['intra', 'inter'], required: true },
      baseCharge: { type: Number, required: true },
      weightCharge: { type: Number, required: true },
      codSurcharge: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },

    status: {
      type: String,
      enum: ['Placed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed'],
      default: 'Placed',
    },

    assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Failed delivery / reschedule handling
    failureReason: { type: String },
    rescheduledDate: { type: Date },
    isRescheduled: { type: Boolean, default: false },
    previousAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // for audit when reassigned

    // Admin manual overrides
    manuallyOverridden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
