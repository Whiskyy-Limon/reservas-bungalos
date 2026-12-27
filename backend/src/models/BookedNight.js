const mongoose = require('mongoose');

// Una fila por cada noche ocupada de cada bungaló.
// El índice único (bungaló + fecha) hace imposible que dos reservas tomen la misma noche,
// incluso si dos personas reservan exactamente al mismo tiempo.
const bookedNightSchema = new mongoose.Schema({
  bungalow: { type: mongoose.Schema.Types.ObjectId, ref: 'Bungalow', required: true },
  date: { type: Date, required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
});

bookedNightSchema.index({ bungalow: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('BookedNight', bookedNightSchema);
