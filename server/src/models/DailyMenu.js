const mongoose = require('mongoose');

const extraItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true },
    category: { type: String, enum: ['veg', 'nonveg', 'dessert'], default: 'veg' },
    available: { type: Boolean, default: true },
  },
  { _id: true }
);

const dailyMenuSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    baseMeal: {
      name: { type: String, required: true },
      description: { type: String, default: '' },
      price: { type: Number, required: true },
      available: { type: Boolean, default: true },
    },
    extras: [extraItemSchema],
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

// One menu per provider per date
dailyMenuSchema.index({ providerId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyMenu', dailyMenuSchema);
