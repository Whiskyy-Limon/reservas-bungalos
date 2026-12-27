const { z } = require('zod');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const service = require('../services/booking.service');

const createSchema = z.object({
  bungalowId: z.string().regex(/^[a-f\d]{24}$/i, 'Bungaló no válido'),
  checkIn: z.string(),
  checkOut: z.string(),
  guests: z.coerce.number().int().min(1, 'Debe haber al menos 1 huésped').max(20),
  notes: z.string().trim().max(500).optional(),
});

const paySchema = z.object({
  cardNumber: z.string().min(1, 'Escribe el número de tarjeta'),
  cardName: z.string().min(1, 'Escribe el nombre del titular'),
  expiry: z.string().min(1, 'Escribe el vencimiento'),
  cvv: z.string().min(1, 'Escribe el CVV'),
});

const POPULATE = [
  { path: 'bungalow', select: 'name images pricePerNight capacity' },
  { path: 'user', select: 'name email phone' },
];

async function findAllowed(req) {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError(404, 'Reserva no encontrada');
  const isOwner = booking.user.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') throw new AppError(404, 'Reserva no encontrada');
  return booking;
}

async function create(req, res) {
  const booking = await service.createBooking({ user: req.user, ...req.body });
  await booking.populate(POPULATE);
  res.status(201).json({ item: booking });
}

async function mine(req, res) {
  await service.releaseExpiredHolds();
  const items = await Booking.find({ user: req.user._id }).sort({ checkIn: -1 }).populate(POPULATE);
  res.json({ items });
}

async function getOne(req, res) {
  await service.releaseExpiredHolds();
  const booking = await findAllowed(req);
  await booking.populate(POPULATE);
  res.json({ item: booking });
}

async function pay(req, res) {
  const booking = await findAllowed(req);
  if (!booking.user.equals(req.user._id)) throw new AppError(403, 'Solo quien hizo la reserva puede pagarla');
  await service.payBooking(booking, req.body);
  await booking.populate(POPULATE);
  res.json({ item: booking, message: 'Pago aprobado. ¡Tu reserva está confirmada!' });
}

async function cancel(req, res) {
  const booking = await findAllowed(req);
  await service.cancelBooking(booking, { byAdmin: req.user.role === 'admin' });
  await booking.populate(POPULATE);
  res.json({ item: booking, message: 'Reserva cancelada' });
}

module.exports = { create, mine, getOne, pay, cancel, createSchema, paySchema };
