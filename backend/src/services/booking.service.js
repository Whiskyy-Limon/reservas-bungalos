const crypto = require('crypto');
const env = require('../config/env');
const Booking = require('../models/Booking');
const BookedNight = require('../models/BookedNight');
const Bungalow = require('../models/Bungalow');
const AppError = require('../utils/AppError');
const payments = require('./payment.service');
const { parseDay, addDays, nightsBetween, eachNight, today, formatDay } = require('../utils/dates');

function newCode() {
  return `BG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// Revisa fechas y devuelve { checkIn, checkOut, nights } o lanza un error claro.
function validateStay(checkInText, checkOutText) {
  const checkIn = parseDay(checkInText);
  const checkOut = parseDay(checkOutText);
  if (!checkIn || !checkOut) throw new AppError(400, 'Las fechas deben tener el formato AAAA-MM-DD');

  const nights = nightsBetween(checkIn, checkOut);
  const now = today(env.timeZone);
  if (checkIn < now) throw new AppError(400, 'La fecha de llegada no puede estar en el pasado');
  if (nights < 1) throw new AppError(400, 'La salida debe ser al menos un día después de la llegada');
  if (nights > env.maxNights) throw new AppError(400, `Puedes reservar como máximo ${env.maxNights} noches`);
  if (checkIn > addDays(now, env.maxDaysAhead)) {
    throw new AppError(400, 'Solo se puede reservar hasta un año por adelantado');
  }
  return { checkIn, checkOut, nights };
}

async function releaseNights(bookingId) {
  await BookedNight.deleteMany({ booking: bookingId });
}

// Libera las reservas pendientes cuyo tiempo para pagar ya venció.
async function releaseExpiredHolds() {
  const expired = await Booking.find(
    { status: 'pendiente', holdExpiresAt: { $lte: new Date() } },
    { _id: 1 }
  );
  if (!expired.length) return 0;
  const ids = expired.map((b) => b._id);
  await Booking.updateMany(
    { _id: { $in: ids }, status: 'pendiente' },
    { $set: { status: 'expirada', cancelledAt: new Date(), cancelledBy: 'sistema' } }
  );
  await BookedNight.deleteMany({ booking: { $in: ids } });
  return ids.length;
}

async function bookedDates(bungalowId, from, to) {
  await releaseExpiredHolds();
  const nights = await BookedNight.find(
    { bungalow: bungalowId, date: { $gte: from, $lt: to } },
    { date: 1 }
  ).sort({ date: 1 });
  return nights.map((n) => formatDay(n.date));
}

// IDs de bungalós que tienen al menos una noche ocupada en el rango.
async function busyBungalowIds(checkIn, checkOut) {
  await releaseExpiredHolds();
  return BookedNight.distinct('bungalow', { date: { $gte: checkIn, $lt: checkOut } });
}

async function createBooking({ user, bungalowId, checkIn: inText, checkOut: outText, guests, notes }) {
  const { checkIn, checkOut, nights } = validateStay(inText, outText);

  const bungalow = await Bungalow.findOne({ _id: bungalowId, isActive: true });
  if (!bungalow) throw new AppError(404, 'El bungaló no existe o no está disponible');
  if (guests > bungalow.capacity) {
    throw new AppError(400, `Este bungaló recibe como máximo ${bungalow.capacity} huéspedes`);
  }

  await releaseExpiredHolds();
  const clash = await BookedNight.exists({ bungalow: bungalow._id, date: { $gte: checkIn, $lt: checkOut } });
  if (clash) throw new AppError(409, 'Esas fechas ya están ocupadas. Elige otras en el calendario');

  const booking = await Booking.create({
    code: newCode(),
    user: user._id,
    bungalow: bungalow._id,
    checkIn,
    checkOut,
    nights,
    guests,
    notes,
    pricePerNight: bungalow.pricePerNight,
    totalPrice: bungalow.pricePerNight * nights,
    status: 'pendiente',
    holdExpiresAt: new Date(Date.now() + env.holdMinutes * 60 * 1000),
  });

  // Aparta cada noche. Si otra reserva ganó alguna noche un instante antes,
  // el índice único lo detecta y se deshace todo.
  try {
    await BookedNight.insertMany(
      eachNight(checkIn, checkOut).map((date) => ({ bungalow: bungalow._id, date, booking: booking._id })),
      { ordered: true }
    );
  } catch (err) {
    await releaseNights(booking._id);
    await Booking.deleteOne({ _id: booking._id });
    if (err.code === 11000) {
      throw new AppError(409, 'Alguien acaba de reservar esas fechas. Elige otras en el calendario');
    }
    throw err;
  }

  return booking;
}

async function payBooking(booking, card) {
  if (booking.status !== 'pendiente') {
    throw new AppError(400, `Esta reserva no se puede pagar porque está ${booking.status}`);
  }
  if (booking.holdExpiresAt && booking.holdExpiresAt <= new Date()) {
    await releaseExpiredHolds();
    throw new AppError(410, 'Se acabó el tiempo para pagar y las fechas se liberaron. Haz una nueva reserva');
  }

  const result = await payments.charge(card, booking.totalPrice);
  booking.payment.attempts += 1;

  if (!result.approved) {
    booking.payment.status = 'fallido';
    booking.payment.lastError = result.reason;
    await booking.save();
    throw new AppError(result.invalid ? 400 : 402, result.reason);
  }

  booking.status = 'confirmada';
  booking.holdExpiresAt = undefined;
  booking.payment.status = 'pagado';
  booking.payment.brand = result.brand;
  booking.payment.last4 = result.last4;
  booking.payment.transactionId = result.transactionId;
  booking.payment.lastError = undefined;
  booking.payment.paidAt = new Date();
  await booking.save();
  return booking;
}

async function cancelBooking(booking, { byAdmin }) {
  if (['cancelada', 'expirada'].includes(booking.status)) {
    throw new AppError(400, 'Esta reserva ya no está activa');
  }
  const now = today(env.timeZone);
  if (booking.checkOut <= now) throw new AppError(400, 'No se puede cancelar una estadía que ya terminó');

  if (!byAdmin && booking.status === 'confirmada') {
    const limit = addDays(booking.checkIn, -env.minDaysToCancel);
    if (now > limit) {
      throw new AppError(
        400,
        `Solo puedes cancelar hasta ${env.minDaysToCancel} días antes de la llegada. Escríbenos para ayudarte`
      );
    }
  }

  booking.status = 'cancelada';
  booking.cancelledAt = new Date();
  booking.cancelledBy = byAdmin ? 'admin' : 'cliente';
  booking.holdExpiresAt = undefined;
  if (booking.payment.status === 'pagado') {
    booking.payment.status = 'reembolsado'; // reembolso simulado
    booking.payment.refundedAt = new Date();
  }
  await booking.save();
  await releaseNights(booking._id);
  return booking;
}

module.exports = {
  validateStay,
  releaseExpiredHolds,
  bookedDates,
  busyBungalowIds,
  createBooking,
  payBooking,
  cancelBooking,
};
