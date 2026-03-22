const mongoose = require('mongoose');

const orderExtraSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true }, // price snapshot for billing integrity
  },
  { _id: false }
);

const dailyOrderSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    baseMealQuantity: { type: Number, default: 1, min: 0 },
    extras: [orderExtraSchema],
    specialInstructions: { type: String, default: '' },
    totalAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['confirmed', 'preparing', 'packed', 'delivered', 'cancelled'],
      default: 'confirmed',
    },
    cancelledAt: { type: Date },
    packedAt: { type: Date },
    deliveredAt: { type: Date },
  },
  { timestamps: true }
);

// One order per customer per date
dailyOrderSchema.index({ customerId: 1, date: 1 }, { unique: true });
dailyOrderSchema.index({ providerId: 1, date: 1 });

module.exports = mongoose.model('DailyOrder', dailyOrderSchema);
