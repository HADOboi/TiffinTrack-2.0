const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const Provider = require('../models/Provider');
const Customer = require('../models/Customer');
const JoinRequest = require('../models/JoinRequest');
const DailyMenu = require('../models/DailyMenu');
const DailyOrder = require('../models/DailyOrder');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { buildGoogleMapsRoute } = require('../services/routeService');

const router = express.Router();

// ─── PUBLIC ROUTES ───────────────────────────────────────────────────────────

// GET /providers — list providers (filter by area/availability optional)
router.get('/', async (req, res) => {
  try {
    const providers = await Provider.find({})
      .populate('userId', 'phone name')
      .select('-upiId');
    res.json(providers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me — must come before /:id to avoid collision
router.get('/me', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id }).populate('userId', 'phone name language');
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' });
    res.json(provider);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /providers/me
router.put('/me', auth, requireRole('provider'), async (req, res) => {
  try {
    const { businessName, description, address, deliveryRadius, cutoffTime, upiId } = req.body;
    const provider = await Provider.findOneAndUpdate(
      { userId: req.user._id },
      { businessName, description, address, deliveryRadius, cutoffTime, upiId },
      { new: true }
    );
    res.json(provider);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me/customers
router.get('/me/customers', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const customers = await Customer.find({ providerId: provider._id, isActive: true })
      .populate('userId', 'phone name language');
    res.json(customers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /providers/me/daily-menu
router.post('/me/daily-menu', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const { date, baseMeal, extras, notes } = req.body;
    if (!date || !baseMeal) return res.status(400).json({ message: 'date and baseMeal are required' });

    const menu = await DailyMenu.findOneAndUpdate(
      { providerId: provider._id, date },
      { providerId: provider._id, date, baseMeal, extras: extras || [], notes },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(menu);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me/daily-menu?date=YYYY-MM-DD
router.get('/me/daily-menu', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const menu = await DailyMenu.findOne({ providerId: provider._id, date });
    if (!menu) return res.status(404).json({ message: 'No menu for this date' });
    res.json(menu);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me/orders?date=YYYY-MM-DD
router.get('/me/orders', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const orders = await DailyOrder.find({ providerId: provider._id, date })
      .populate({ path: 'customerId', populate: { path: 'userId', select: 'phone name' } });
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me/kitchen-summary?date=YYYY-MM-DD
router.get('/me/kitchen-summary', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const date = req.query.date || new Date().toISOString().slice(0, 10);

    const [summary] = await DailyOrder.aggregate([
      { $match: { providerId: provider._id, date, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: null,
          totalMeals: { $sum: '$baseMealQuantity' },
          extrasArrays: { $push: '$extras' },
          orderCount: { $sum: 1 },
        },
      },
    ]);

    if (!summary) return res.json({ date, totalMeals: 0, extras: [], orderCount: 0 });

    // Aggregate extras across all orders
    const extrasMap = {};
    summary.extrasArrays.forEach((arr) => {
      arr.forEach((e) => {
        extrasMap[e.name] = (extrasMap[e.name] || 0) + e.quantity;
      });
    });

    res.json({
      date,
      totalMeals: summary.totalMeals,
      orderCount: summary.orderCount,
      extras: Object.entries(extrasMap).map(([name, total]) => ({ name, total })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /providers/me/orders/:id/status
router.put('/me/orders/:id/status', auth, requireRole('provider'), async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['confirmed', 'preparing', 'packed', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const update = { status };
    if (status === 'packed') update.packedAt = new Date();
    if (status === 'delivered') update.deliveredAt = new Date();
    if (status === 'cancelled') update.cancelledAt = new Date();

    const order = await DailyOrder.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me/delivery-route?date=YYYY-MM-DD
router.get('/me/delivery-route', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const date = req.query.date || new Date().toISOString().slice(0, 10);

    const orders = await DailyOrder.find({
      providerId: provider._id,
      date,
      status: { $ne: 'cancelled' },
    }).populate({
      path: 'customerId',
      populate: { path: 'userId', select: 'name phone' },
    });

    // Collect each customer's default address
    const destinations = orders
      .map((o) => {
        const addresses = o.customerId?.addresses || [];
        const addr = addresses.find((a) => a.isDefault) || addresses[0];
        if (!addr?.lat || !addr?.lng) return null;
        return {
          lat: addr.lat,
          lng: addr.lng,
          text: addr.text,
          name: o.customerId?.userId?.name,
          phone: o.customerId?.userId?.phone,
          orderId: o._id,
        };
      })
      .filter(Boolean);

    if (!destinations.length) {
      return res.json({ mapsUrl: '', destinations: [] });
    }

    const origin = provider.address || { lat: 0, lng: 0 };
    const mapsUrl = buildGoogleMapsRoute(origin, destinations);

    res.json({ mapsUrl, destinations, date });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/me/billing?month=YYYY-MM
router.get('/me/billing', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    const { month } = req.query;
    if (!month) return res.status(400).json({ message: 'month required (YYYY-MM)' });

    const customers = await Customer.find({ providerId: provider._id, isActive: true })
      .populate('userId', 'name phone');

    const billing = await Promise.all(
      customers.map(async (c) => {
        const orders = await DailyOrder.find({
          providerId: provider._id,
          customerId: c._id,
          date: { $regex: `^${month}` },
          status: { $ne: 'cancelled' },
        });
        const totalBilled = orders.reduce((s, o) => s + o.totalAmount, 0);
        const payments = await Payment.find({ customerId: c._id, providerId: provider._id, forMonth: month });
        const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
        return {
          customer: { id: c._id, name: c.userId?.name, phone: c.userId?.phone },
          totalBilled,
          totalPaid,
          balance: totalBilled - totalPaid,
          orderCount: orders.length,
        };
      })
    );

    res.json({ month, billing });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ─── JOIN REQUESTS ────────────────────────────────────────────────────────────

// GET /providers/:providerId/join-requests
router.get('/:providerId/join-requests', auth, requireRole('provider'), async (req, res) => {
  try {
    const provider = await Provider.findOne({ userId: req.user._id });
    if (!provider || provider._id.toString() !== req.params.providerId) {
      return res.status(403).json({ message: 'Not your provider profile' });
    }
    const requests = await JoinRequest.find({ providerId: provider._id, status: 'pending' })
      .populate({ path: 'customerId', populate: { path: 'userId', select: 'name phone' } });
    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /providers/:id — public profile + today/tomorrow menu
router.get('/:id', async (req, res) => {
  try {
    const provider = await Provider.findById(req.params.id)
      .populate('userId', 'phone name')
      .select('-upiId');
    if (!provider) return res.status(404).json({ message: 'Provider not found' });

    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = (() => {
      const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10);
    })();

    const [todayMenu, tomorrowMenu] = await Promise.all([
      DailyMenu.findOne({ providerId: provider._id, date: today }),
      DailyMenu.findOne({ providerId: provider._id, date: tomorrow }),
    ]);

    res.json({ provider, todayMenu, tomorrowMenu });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
