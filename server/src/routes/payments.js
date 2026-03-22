const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const Payment = require('../models/Payment');
const Customer = require('../models/Customer');
const Provider = require('../models/Provider');

const router = express.Router();

// GET /payments/provider?month=YYYY-MM
router.get('/provider', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider) return res.status(404).json({ message: 'Provider not found' });

    const { month } = req.query;
    const query = { providerId: provider._id };
    if (month) query.forMonth = month;

    const payments = await Payment.find(query)
      .populate('customerId', 'userId')
      .sort({ paymentDate: -1 });
    res.json(payments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /payments/customer?month=YYYY-MM
router.get('/customer', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const { month } = req.query;
    const query = { customerId: customer._id };
    if (month) query.forMonth = month;

    const payments = await Payment.find(query).sort({ paymentDate: -1 });
    res.json(payments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /payments
router.post('/', auth, async (req, res) => {
  try {
    const { customerId, amount, paymentDate, forMonth, mode, reference, notes } = req.body;

    let provider, customer, recordedBy;

    if (req.user.role === 'provider') {
      provider = await Provider.findOne({ userId: req.user._id });
      customer = await Customer.findById(customerId);
      recordedBy = 'provider';
    } else if (req.user.role === 'customer') {
      customer = await Customer.findOne({ userId: req.user._id });
      if (!req.body.providerId) return res.status(400).json({ message: 'providerId required formatting payment' });
      provider = await Provider.findById(req.body.providerId);
      recordedBy = 'customer';
    } else {
      return res.status(403).json({ message: 'Forbidden' });
    }

    if (!provider || !customer) return res.status(404).json({ message: 'Provider or customer not found' });

    const payment = await Payment.create({
      providerId: provider._id,
      customerId: customer._id,
      amount,
      paymentDate: paymentDate || new Date(),
      forMonth,
      mode: mode || 'cash',
      reference,
      notes,
      recordedBy,
    });
    res.status(201).json(payment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
