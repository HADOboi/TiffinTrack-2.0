const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const Provider = require('../models/Provider');
const Customer = require('../models/Customer');
const auth = require('../middleware/auth');

const router = express.Router();

// Rate limit: max 5 OTP requests per 10 minutes per IP
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: { message: 'Too many OTP requests. Please try again after 10 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /auth/send-otp
router.post('/send-otp', otpLimiter, async (req, res) => {
  try {
    let { phone } = req.body;
    if (!phone) return res.status(400).json({ message: 'Phone number is required' });

    phone = phone.trim();
    if (/^\d{10}$/.test(phone)) {
      phone = '+91' + phone;
    } else if (!/^\+91\d{10}$/.test(phone)) {
      return res.status(400).json({ message: 'Invalid phone number. Use 10 digits or +91 format.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    if (process.env.NODE_ENV === 'development') {
      console.log(`[DEV OTP] ${phone}: ${otp}`);
    }

    // Upsert user by phone, store OTP
    await User.findOneAndUpdate(
      { phone },
      { phone, otp, otpExpiry },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json({ message: 'OTP sent', phone });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    let { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ message: 'Phone and OTP required' });

    phone = phone.trim();
    if (/^\d{10}$/.test(phone)) {
      phone = '+91' + phone;
    }

    const user = await User.findOne({ phone });
    if (!user) return res.status(404).json({ message: 'User not found. Send OTP first.' });
    if (!user.otp || user.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });
    if (user.otpExpiry < new Date()) return res.status(400).json({ message: 'OTP expired' });

    // Clear OTP
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.json({
      token,
      user: {
        id: user._id,
        phone: user.phone,
        name: user.name,
        role: user.role,
        language: user.language,
      },
      profileComplete: user.role !== 'pending',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /auth/complete-profile
router.post('/complete-profile', auth, async (req, res) => {
  try {
    const { role, name, language, businessName, description, address, cutoffTime, upiId } = req.body;

    if (!['provider', 'customer'].includes(role)) {
      return res.status(400).json({ message: 'Role must be provider or customer' });
    }
    if (!name) return res.status(400).json({ message: 'Name is required' });

    // Update user
    req.user.role = role;
    req.user.name = name;
    if (language) req.user.language = language;
    await req.user.save();

    let profile;
    if (role === 'provider') {
      if (!businessName) return res.status(400).json({ message: 'Business name required for providers' });
      profile = await Provider.findOneAndUpdate(
        { userId: req.user._id },
        { userId: req.user._id, businessName, description, address, cutoffTime, upiId },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    } else {
      profile = await Customer.findOneAndUpdate(
        { userId: req.user._id },
        { userId: req.user._id },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    res.json({
      message: 'Profile complete',
      user: { id: req.user._id, phone: req.user.phone, name: req.user.name, role, language: req.user.language },
      profile,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
