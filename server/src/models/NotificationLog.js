const mongoose = require('mongoose');

const notificationLogSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider' },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    type: { type: String, enum: ['reminder', 'bill', 'welcome', 'status'], required: true },
    channel: { type: String, enum: ['whatsapp_deeplink'], default: 'whatsapp_deeplink' },
    content: { type: String, required: true },
    status: { type: String, enum: ['generated', 'clicked'], default: 'generated' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('NotificationLog', notificationLogSchema);
