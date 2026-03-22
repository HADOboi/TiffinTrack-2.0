const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true, trim: true },
    name: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['provider', 'customer', 'pending'], default: 'pending' },
    language: { type: String, enum: ['en', 'ml'], default: 'en' },
    isActive: { type: Boolean, default: true },
    // OTP fields
    otp: { type: String },
    otpExpiry: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
