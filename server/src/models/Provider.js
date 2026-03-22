const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    lat: { type: Number },
    lng: { type: Number },
    plusCode: { type: String },
    landmark: { type: String },
  },
  { _id: false }
);

const providerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    profileImage: { type: String, default: '' },
    address: addressSchema,
    deliveryRadius: { type: Number, default: 5 }, // km
    cutoffTime: { type: String, default: '21:00' }, // HH:mm — previous night
    upiId: { type: String, default: '' },
    rating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Provider', providerSchema);
