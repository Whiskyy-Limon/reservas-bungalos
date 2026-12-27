const { z } = require('zod');
const Booking = require('../models/Booking');
const Bungalow = require('../models/Bungalow');
const User = require('../models/User');
const service = require('../services/booking.service');
const env = require('../config/env');
const { parseDay, addDays, today, nightsBetween } = require('../utils/dates');

const bookingsQuery = z.object({
  status: z.enum(['pendiente', 'confirmada', 'cancelada', 'expirada']).optional(),
  bungalow: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  q: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

async function listBookings(req, res) {
  await service.releaseExpiredHolds();
  const { status, bungalow, from, to, q, page, limit } = req.validQuery;
  const filter = {};
  if (status) filter.status = status;
  if (bungalow) filter.bungalow = bungalow;
  // Reservas cuya estadía se cruza con el rango [from, to).
  if (from) filter.checkOut = { $gt: parseDay(from) };
  if (to) filter.checkIn = { $lt: parseDay(to) };
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find(
      { $or: [{ name: new RegExp(safe, 'i') }, { email: new RegExp(safe, 'i') }] },
      { _id: 1 }
    );
    filter.$or = [{ code: new RegExp(safe, 'i') }, { user: { $in: users.map((u) => u._id) } }];
  }

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ checkIn: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('bungalow', 'name')
      .populate('user', 'name email phone'),
    Booking.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

async function stats(_req, res) {
  await service.releaseExpiredHolds();
  const now = today(env.timeZone);
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [byStatus, revenue, activeBungalows, upcoming, monthBookings, clients] = await Promise.all([
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { 'payment.status': 'pagado' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]),
    Bungalow.countDocuments({ isActive: true }),
    Booking.find({ status: 'confirmada', checkIn: { $gte: now, $lt: addDays(now, 7) } })
      .sort({ checkIn: 1 })
      .populate('bungalow', 'name')
      .populate('user', 'name phone'),
    Booking.find({ status: 'confirmada', checkIn: { $lt: monthEnd }, checkOut: { $gt: monthStart } }),
    User.countDocuments({ role: 'cliente' }),
  ]);

  // Noches ocupadas este mes / noches disponibles este mes.
  const bookedNights = monthBookings.reduce((sum, b) => {
    const start = b.checkIn > monthStart ? b.checkIn : monthStart;
    const end = b.checkOut < monthEnd ? b.checkOut : monthEnd;
    return sum + nightsBetween(start, end);
  }, 0);
  const capacityNights = activeBungalows * nightsBetween(monthStart, monthEnd);

  res.json({
    bookingsByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    revenue: revenue[0] ? revenue[0].total : 0,
    activeBungalows,
    clients,
    occupancyThisMonth: capacityNights ? Math.round((bookedNights / capacityNights) * 100) : 0,
    upcomingCheckIns: upcoming,
  });
}

async function listUsers(_req, res) {
  const items = await User.find().sort({ createdAt: -1 });
  res.json({ items: items.map((u) => ({ ...u.toPublic(), createdAt: u.createdAt })) });
}

module.exports = { listBookings, stats, listUsers, bookingsQuery };
