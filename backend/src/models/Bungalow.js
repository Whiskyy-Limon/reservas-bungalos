const mongoose = require('mongoose');

const bungalowSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    capacity: { type: Number, required: true, min: 1, max: 20 },
    bedrooms: { type: Number, default: 1, min: 0, max: 10 },
    bathrooms: { type: Number, default: 1, min: 0, max: 10 },
    pricePerNight: { type: Number, required: true, min: 1 }, // en soles (PEN)
    amenities: [{ type: String, trim: true, maxlength: 40 }],
    images: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bungalow', bungalowSchema);
