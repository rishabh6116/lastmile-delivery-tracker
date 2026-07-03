const RateCard = require('../models/RateCard');
const CodSurcharge = require('../models/CodSurcharge');
const { detectZone } = require('./zoneService');

// Volumetric weight formula (fixed per assignment spec): L x B x H / 5000, cm and kg.
const calcVolumetricWeight = ({ length, breadth, height }) => {
  return Number(((length * breadth * height) / 5000).toFixed(2));
};

/**
 * Full rate calculation pipeline. Returns everything the frontend needs
 * to show a charge breakdown before the customer confirms the order.
 *
 * @param {Object} params
 * @param {string} params.pickupArea
 * @param {string} params.dropArea
 * @param {Object} params.dimensions { length, breadth, height } in cm
 * @param {number} params.actualWeight in kg
 * @param {'B2B'|'B2C'} params.orderType
 * @param {'Prepaid'|'COD'} params.paymentType
 */
const calculateCharge = async ({ pickupArea, dropArea, dimensions, actualWeight, orderType, paymentType }) => {
  // 1. Zone detection
  const pickupZone = await detectZone(pickupArea);
  const dropZone = await detectZone(dropArea);
  const rateType = String(pickupZone._id) === String(dropZone._id) ? 'intra' : 'inter';

  // 2. Volumetric weight vs actual weight -> bill on the higher one
  const volumetricWeight = calcVolumetricWeight(dimensions);
  const billableWeight = Math.max(actualWeight, volumetricWeight);

  // 3. Rate card lookup (admin-configurable, no hardcoding)
  const rateCard = await RateCard.findOne({ orderType, rateType });
  if (!rateCard) {
    const err = new Error(`No rate card configured for ${orderType} / ${rateType}. Ask admin to configure it.`);
    err.statusCode = 400;
    throw err;
  }
  const effectiveWeight = Math.max(billableWeight, rateCard.minWeight || 0);
  const weightCharge = Number((effectiveWeight * rateCard.ratePerKg).toFixed(2));
  const baseCharge = rateCard.baseCharge || 0;

  // 4. COD surcharge, if applicable
  let codSurcharge = 0;
  if (paymentType === 'COD') {
    const cod = await CodSurcharge.findOne({ orderType });
    if (cod) {
      codSurcharge = Number(
        (cod.flatAmount + ((baseCharge + weightCharge) * (cod.percentOfCharge || 0)) / 100).toFixed(2)
      );
    }
  }

  const total = Number((baseCharge + weightCharge + codSurcharge).toFixed(2));

  return {
    pickupZone,
    dropZone,
    rateType,
    volumetricWeight,
    billableWeight: effectiveWeight,
    charge: { rateType, baseCharge, weightCharge, codSurcharge, total },
  };
};

module.exports = { calculateCharge, calcVolumetricWeight };
