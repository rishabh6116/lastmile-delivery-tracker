const nodemailer = require('nodemailer');

let transporter = null;
const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  return transporter;
};

// Fire-and-forget style, but awaited by caller and wrapped in try/catch
// so a failed email never blocks the order/status API response.
const sendEmail = async ({ to, subject, html }) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`[email skipped - no credentials configured] to=${to} subject="${subject}"`);
      return;
    }
    await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error('Email send failed:', err.message);
  }
};

const statusEmailTemplates = {
  Placed: (order) => ({
    subject: `Order ${order.orderNumber} confirmed`,
    html: `<p>Your order <b>${order.orderNumber}</b> has been placed. Total charge: <b>₹${order.charge.total}</b>.</p>`,
  }),
  'Picked Up': (order) => ({
    subject: `Order ${order.orderNumber} picked up`,
    html: `<p>Your package for order <b>${order.orderNumber}</b> has been picked up by our agent.</p>`,
  }),
  'In Transit': (order) => ({
    subject: `Order ${order.orderNumber} is in transit`,
    html: `<p>Your order <b>${order.orderNumber}</b> is on its way.</p>`,
  }),
  'Out for Delivery': (order) => ({
    subject: `Order ${order.orderNumber} is out for delivery`,
    html: `<p>Your order <b>${order.orderNumber}</b> is out for delivery today.</p>`,
  }),
  Delivered: (order) => ({
    subject: `Order ${order.orderNumber} delivered`,
    html: `<p>Your order <b>${order.orderNumber}</b> has been delivered. Thank you!</p>`,
  }),
  Failed: (order) => ({
    subject: `Delivery attempt failed for order ${order.orderNumber}`,
    html: `<p>We were unable to deliver order <b>${order.orderNumber}</b>${order.failureReason ? ` (${order.failureReason})` : ''}. Please log in to reschedule your delivery.</p>`,
  }),
};

const sendStatusEmail = async (order, customerEmail) => {
  const template = statusEmailTemplates[order.status];
  if (!template) return;
  const { subject, html } = template(order);
  await sendEmail({ to: customerEmail, subject, html });
};

module.exports = { sendEmail, sendStatusEmail };
