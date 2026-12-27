const mongoose = require('mongoose');

// pendiente  -> creada, esperando el pago (las fechas quedan apartadas unos minutos)
// confirmada -> pagada
// cancelada  -> anulada por el cliente o el administrador
// expirada   -> no se pagó a tiempo y las fechas se liberaron
const BOOKING_STATUS = ['pendiente', 'confirmada', 'cancelada', 'expirada'];
const PAYMENT_STATUS = ['pendiente', 'pagado', 'fallido', 'reembolsado'];

const paymentSchema = new mongoose.Schema(
  {
    status: { type: String, enum: PAYMENT_STATUS, default: 'pendiente' },
    method: { type: String, default: 'tarjeta (simulada)' },
    brand: String,
    last4: String, // nunca se guarda el número completo de la tarjeta
    transactionId: String,
    attempts: { type: Number, default: 0 },
    lastError: String,
    paidAt: Date,
    refundedAt: Date,
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bungalow: { type: mongoose.Schema.Types.ObjectId, ref: 'Bungalow', required: true, index: true },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    nights: { type: Number, required: true, min: 1 },
    guests: { type: Number, required: true, min: 1 },
    pricePerNight: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    notes: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: BOOKING_STATUS, default: 'pendiente', index: true },
    holdExpiresAt: Date,
    payment: { type: paymentSchema, default: () => ({}) },
    cancelledAt: Date,
    cancelledBy: { type: String, enum: ['cliente', 'admin', 'sistema'] },
  },
  { timestamps: true }
);

bookingSchema.index({ status: 1, holdExpiresAt: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.BOOKING_STATUS = BOOKING_STATUS;
module.exports.PAYMENT_STATUS = PAYMENT_STATUS;
