const mongoose = require('mongoose');

const savedAddressSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Home' },
    text: { type: String, required: true },
    lat: { type: Number },
    lng: { type: Number },
    landmark: { type: String },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const customerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    // Array of active provider IDs this customer orders from
    providerIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Provider' }],
    addresses: [savedAddressSchema],
    permanentInstructions: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Customer', customerSchema);
