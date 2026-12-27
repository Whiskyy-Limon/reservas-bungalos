const { z } = require('zod');
const Bungalow = require('../models/Bungalow');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const bookings = require('../services/booking.service');
const { parseDay, addDays, nightsBetween, today } = require('../utils/dates');
const env = require('../config/env');

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Usa el formato AAAA-MM-DD');

const listQuery = z.object({
  checkIn: day.optional(),
  checkOut: day.optional(),
  guests: z.coerce.number().int().min(1).max(20).optional(),
  all: z.enum(['true', 'false']).optional(),
});

const bungalowSchema = z.object({
  name: z.string().trim().min(3).max(80),
  description: z.string().trim().min(10).max(1500),
  capacity: z.coerce.number().int().min(1).max(20),
  bedrooms: z.coerce.number().int().min(0).max(10).default(1),
  bathrooms: z.coerce.number().int().min(0).max(10).default(1),
  pricePerNight: z.coerce.number().positive().max(100000),
  amenities: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  images: z.array(z.string().trim().min(1).max(500)).max(10).default([]),
  isActive: z.boolean().default(true),
});

const availabilityQuery = z.object({ from: day.optional(), to: day.optional() });

async function list(req, res) {
  const { checkIn, checkOut, guests, all } = req.validQuery;
  const isAdmin = req.user && req.user.role === 'admin';
  const filter = isAdmin && all === 'true' ? {} : { isActive: true };
  if (guests) filter.capacity = { $gte: guests };

  if (checkIn || checkOut) {
    if (!checkIn || !checkOut) throw new AppError(400, 'Envía la fecha de llegada y la de salida');
    const stay = bookings.validateStay(checkIn, checkOut);
    const busy = await bookings.busyBungalowIds(stay.checkIn, stay.checkOut);
    filter._id = { $nin: busy };
  }

  const items = await Bungalow.find(filter).sort({ pricePerNight: 1 });
  res.json({ items });
}

async function getOne(req, res) {
  const bungalow = await Bungalow.findById(req.params.id);
  const isAdmin = req.user && req.user.role === 'admin';
  if (!bungalow || (!bungalow.isActive && !isAdmin)) throw new AppError(404, 'Bungaló no encontrado');
  res.json({ item: bungalow });
}

async function availability(req, res) {
  const bungalow = await Bungalow.findById(req.params.id);
  if (!bungalow) throw new AppError(404, 'Bungaló no encontrado');

  const { from: fromText, to: toText } = req.validQuery;
  const from = fromText ? parseDay(fromText) : today(env.timeZone);
  const to = toText ? parseDay(toText) : addDays(from, 90);
  if (!from || !to || to <= from) throw new AppError(400, 'Rango de fechas no válido');
  if (nightsBetween(from, to) > 400) throw new AppError(400, 'Consulta como máximo 400 días a la vez');

  res.json({ bookedDates: await bookings.bookedDates(bungalow._id, from, to) });
}

async function create(req, res) {
  const item = await Bungalow.create(req.body);
  res.status(201).json({ item });
}

async function update(req, res) {
  const item = await Bungalow.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!item) throw new AppError(404, 'Bungaló no encontrado');
  res.json({ item });
}

// Si el bungaló ya tiene reservas, se desactiva en lugar de borrarse para no perder el historial.
async function remove(req, res) {
  const item = await Bungalow.findById(req.params.id);
  if (!item) throw new AppError(404, 'Bungaló no encontrado');

  const active = await Booking.exists({
    bungalow: item._id,
    status: { $in: ['pendiente', 'confirmada'] },
    checkOut: { $gt: today(env.timeZone) },
  });
  if (active) throw new AppError(409, 'Tiene reservas activas. Cancélalas o espera a que terminen');

  const hasHistory = await Booking.exists({ bungalow: item._id });
  if (hasHistory) {
    item.isActive = false;
    await item.save();
    return res.json({ item, message: 'Tenía reservas pasadas, así que se desactivó en lugar de borrarse' });
  }
  await item.deleteOne();
  return res.json({ message: 'Bungaló eliminado' });
}

module.exports = {
  list,
  getOne,
  availability,
  create,
  update,
  remove,
  listQuery,
  availabilityQuery,
  bungalowSchema,
  bungalowUpdateSchema: bungalowSchema.partial(),
};
