const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const JoinRequest = require('../models/JoinRequest');
const Customer = require('../models/Customer');
const Provider = require('../models/Provider');

const router = express.Router();

// POST /join-requests  — customer applies to join a provider
router.post('/', auth, requireRole('customer'), async (req, res) => {
  try {
    const { providerId, address, message } = req.body;
    if (!providerId) return res.status(400).json({ message: 'providerId is required' });

    const customer = await Customer.findOne({ userId: req.user._id });
    if (!customer) return res.status(404).json({ message: 'Customer profile not found' });
    // A customer can apply to multiple providers, so we no longer block based on provider assigned.

    const provider = await Provider.findById(providerId);
    if (!provider) return res.status(404).json({ message: 'Provider not found' });

    // Check for existing pending request
    const existing = await JoinRequest.findOne({
      customerId: customer._id,
      providerId,
      status: 'pending',
    });
    if (existing) return res.status(400).json({ message: 'You already have a pending request to this provider' });

    const joinRequest = await JoinRequest.create({
      customerId: customer._id,
      providerId,
      address,
      message,
    });

    res.status(201).json(joinRequest);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /join-requests/:id  — provider accepts or rejects
router.put('/:id', auth, requireRole('provider'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'status must be accepted or rejected' });
    }

    const provider = await Provider.findOne({ userId: req.user._id });
    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) return res.status(404).json({ message: 'Join request not found' });
    if (joinRequest.providerId.toString() !== provider._id.toString()) {
      return res.status(403).json({ message: 'Not your join request' });
    }
    if (joinRequest.status !== 'pending') {
      return res.status(400).json({ message: 'Request already responded to' });
    }

    joinRequest.status = status;
    joinRequest.respondedAt = new Date();
    await joinRequest.save();

    // If accepted, assign provider to customer
    if (status === 'accepted') {
      await Customer.findByIdAndUpdate(joinRequest.customerId, { $addToSet: { providerIds: provider._id } });
      // Add customer's join address as default saved address if address provided
      if (joinRequest.address?.text) {
        const customer = await Customer.findById(joinRequest.customerId);
        if (customer.addresses.length === 0) {
          customer.addresses.push({ ...joinRequest.address, label: 'Home', isDefault: true });
          await customer.save();
        }
      }
    }

    res.json({ message: `Request ${status}`, joinRequest });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
