const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const Customer = require('../models/Customer');
const DailyMenu = require('../models/DailyMenu');
const DailyOrder = require('../models/DailyOrder');
const Payment = require('../models/Payment');
const Provider = require('../models/Provider');
const { isCutoffPassed } = require('../services/orderService');

const router = express.Router();

// GET /customers/me
router.get('/me', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id })
      .populate('userId', 'phone name language')
      .populate('providerIds', 'businessName address rating cutoffTime');
    if (!customer) return res.status(404).json({ message: 'Customer profile not found' });
    res.json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /customers/me
router.put('/me', auth, requireRole('customer'), async (req, res) => {
  try {
    const { permanentInstructions, language } = req.body;
    const customer = await Customer.findOneAndUpdate(
      { userId: req.user._id },
      { permanentInstructions },
      { new: true }
    );
    if (language) {
      req.user.language = language;
      await req.user.save();
    }
    res.json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /customers/me/addresses
router.post('/me/addresses', auth, requireRole('customer'), async (req, res) => {
  try {
    const { label, text, lat, lng, landmark, isDefault } = req.body;
    const customer = await Customer.findOne({ userId: req.user._id });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    if (isDefault) {
      customer.addresses.forEach((a) => (a.isDefault = false));
    }
    customer.addresses.push({ label, text, lat, lng, landmark, isDefault: isDefault || false });
    await customer.save();
    res.status(201).json(customer.addresses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /customers/me/addresses/:id
router.put('/me/addresses/:id', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    const addr = customer.addresses.id(req.params.id);
    if (!addr) return res.status(404).json({ message: 'Address not found' });
    if (req.body.isDefault) customer.addresses.forEach((a) => (a.isDefault = false));
    Object.assign(addr, req.body);
    await customer.save();
    res.json(customer.addresses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /customers/me/addresses/:id
router.delete('/me/addresses/:id', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    customer.addresses.pull(req.params.id);
    await customer.save();
    res.json({ message: 'Address removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /customers/me/providers
router.get('/me/providers', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    if (!customer?.providerIds?.length) return res.json([]);
    const providers = await Provider.find({ _id: { $in: customer.providerIds } }).populate('userId', 'phone name');
    res.json(providers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /customers/me/daily-menu?providerId=...&date=YYYY-MM-DD  (default: tomorrow)
router.get('/me/daily-menu', auth, requireRole('customer'), async (req, res) => {
  try {
    const { providerId } = req.query;
    if (!providerId) return res.status(400).json({ message: 'providerId required' });

    let date = req.query.date;
    if (!date) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      date = d.toISOString().slice(0, 10);
    }

    const menu = await DailyMenu.findOne({ providerId, date });
    if (!menu) return res.status(404).json({ message: 'No menu for this date' });
    res.json(menu);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /customers/me/orders  (upsert by date, cutoff check)
router.post('/me/orders', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    const { providerId, date, baseMealQuantity, extras, specialInstructions } = req.body;
    if (!providerId || !date) return res.status(400).json({ message: 'providerId and date are required' });

    const provider = await Provider.findById(providerId);
    if (!provider) return res.status(404).json({ message: 'Provider not found' });

    if (isCutoffPassed(provider.cutoffTime, date)) {
      return res.status(403).json({ message: 'Order cutoff has passed for this date' });
    }

    // Fetch menu for price snapshot
    const menu = await DailyMenu.findOne({ providerId, date });
    if (!menu) return res.status(404).json({ message: 'No menu found for this date' });

    // Build price-snapshotted extras
    const snappedExtras = (extras || []).map((e) => {
      const menuExtra = menu.extras.id(e.extraId) || menu.extras.find((x) => x.name === e.name);
      return { name: e.name, quantity: e.quantity, price: menuExtra ? menuExtra.price : e.price };
    });

    const totalAmount =
      (baseMealQuantity || 1) * menu.baseMeal.price +
      snappedExtras.reduce((sum, e) => sum + e.quantity * e.price, 0);

    const order = await DailyOrder.findOneAndUpdate(
      { customerId: customer._id, providerId, date },
      {
        providerId,
        customerId: customer._id,
        date,
        baseMealQuantity: baseMealQuantity ?? 1,
        extras: snappedExtras,
        specialInstructions,
        totalAmount,
        status: 'confirmed',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /customers/me/orders/:id  (cancel — only before cutoff)
router.delete('/me/orders/:id', auth, requireRole('customer'), async (req, res) => {
  try {
    const order = await DailyOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const provider = await Provider.findById(order.providerId);
    if (isCutoffPassed(provider.cutoffTime, order.date)) {
      return res.status(403).json({ message: 'Cannot cancel after cutoff time' });
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    await order.save();
    
    res.json({ message: 'Order cancelled', order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /customers/me/orders
router.get('/me/orders', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    const orders = await DailyOrder.find({ customerId: customer._id })
      .populate('providerId', 'businessName')
      .sort({ date: -1 });
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /customers/me/bill?month=YYYY-MM
router.get('/me/bill', auth, requireRole('customer'), async (req, res) => {
  try {
    const customer = await Customer.findOne({ userId: req.user._id });
    const { month, providerId } = req.query; // YYYY-MM
    if (!month) return res.status(400).json({ message: 'month parameter required (YYYY-MM)' });

    let filter = { customerId: customer._id, date: { $regex: `^${month}` }, status: { $ne: 'cancelled' } };
    if (providerId) filter.providerId = providerId;

    const orders = await DailyOrder.find(filter).sort({ date: 1 }).populate('providerId', 'businessName');

    const totalBilled = orders.reduce((sum, o) => sum + o.totalAmount, 0);

    let payFilter = { customerId: customer._id, forMonth: month };
    if (providerId) payFilter.providerId = providerId;

    const payments = await Payment.find(payFilter).populate('providerId', 'businessName');
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

    res.json({ month, orders, totalBilled, payments, totalPaid, balance: totalBilled - totalPaid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
