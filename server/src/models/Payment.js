const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    amount: { type: Number, required: true },
    paymentDate: { type: Date, default: Date.now },
    forMonth: { type: String, required: true }, // YYYY-MM
    mode: { type: String, enum: ['cash', 'upi', 'bank'], default: 'cash' },
    reference: { type: String, default: '' },
    notes: { type: String, default: '' },
    recordedBy: { type: String, enum: ['provider', 'customer'], required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);
