// Carga datos de ejemplo: 1 administrador, 2 clientes, 4 bungalós y algunas reservas.
// Uso: npm run seed   (BORRA los datos actuales de la base configurada en MONGO_URI)
const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Bungalow = require('../models/Bungalow');
const Booking = require('../models/Booking');
const BookedNight = require('../models/BookedNight');
const { addDays, eachNight, today } = require('../utils/dates');

const bungalowsData = [
  {
    name: 'Bungaló Molle',
    description:
      'Refugio para dos con cama queen, terraza privada y vista al huerto. Ideal para una escapada en pareja lejos del ruido de la ciudad.',
    capacity: 2,
    bedrooms: 1,
    bathrooms: 1,
    pricePerNight: 190,
    amenities: ['Wifi', 'Terraza privada', 'Desayuno incluido', 'Agua caliente'],
    images: ['/bungalows/molle.svg'],
  },
  {
    name: 'Bungaló Lúcuma',
    description:
      'Espacio acogedor para tres personas, con kitchenette equipada y hamacas frente a la piscina compartida.',
    capacity: 3,
    bedrooms: 1,
    bathrooms: 1,
    pricePerNight: 240,
    amenities: ['Wifi', 'Kitchenette', 'Piscina compartida', 'Hamacas'],
    images: ['/bungalows/lucuma.svg'],
  },
  {
    name: 'Bungaló Palto',
    description:
      'Bungaló familiar de dos ambientes entre árboles de palto. Tiene parrilla, cochera y acceso directo a la piscina.',
    capacity: 4,
    bedrooms: 2,
    bathrooms: 1,
    pricePerNight: 280,
    amenities: ['Wifi', 'Parrilla', 'Cochera', 'Piscina compartida', 'Cocina equipada'],
    images: ['/bungalows/palto.svg'],
  },
  {
    name: 'Bungaló Huarango',
    description:
      'El más amplio: tres dormitorios, sala con chimenea y zona de juegos. Perfecto para grupos de amigos o dos familias.',
    capacity: 6,
    bedrooms: 3,
    bathrooms: 2,
    pricePerNight: 420,
    amenities: ['Wifi', 'Chimenea', 'Parrilla', 'Cochera', 'Piscina compartida', 'Zona de juegos'],
    images: ['/bungalows/huarango.svg'],
  },
];

async function addBooking({ user, bungalow, startInDays, nights, status, guests = 2 }) {
  const checkIn = addDays(today(env.timeZone), startInDays);
  const checkOut = addDays(checkIn, nights);
  const paid = status === 'confirmada' || status === 'cancelada';
  const booking = await Booking.create({
    code: `BG-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
    user: user._id,
    bungalow: bungalow._id,
    checkIn,
    checkOut,
    nights,
    guests,
    pricePerNight: bungalow.pricePerNight,
    totalPrice: bungalow.pricePerNight * nights,
    status,
    payment: paid
      ? {
          status: status === 'cancelada' ? 'reembolsado' : 'pagado',
          brand: 'Visa',
          last4: '4242',
          transactionId: `SIM-SEED${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
          attempts: 1,
          paidAt: addDays(checkIn, -10),
          refundedAt: status === 'cancelada' ? addDays(checkIn, -5) : undefined,
        }
      : undefined,
    cancelledAt: status === 'cancelada' ? addDays(checkIn, -5) : undefined,
    cancelledBy: status === 'cancelada' ? 'cliente' : undefined,
  });
  // Solo las reservas activas que aún no terminan ocupan noches.
  if (status === 'confirmada' && checkOut > today(env.timeZone)) {
    await BookedNight.insertMany(
      eachNight(checkIn, checkOut).map((date) => ({ bungalow: bungalow._id, date, booking: booking._id }))
    );
  }
  return booking;
}

async function seed() {
  await connectDB();
  console.log(`Sembrando datos en ${env.mongoUri} ...`);

  await Promise.all([User.deleteMany({}), Bungalow.deleteMany({}), Booking.deleteMany({}), BookedNight.deleteMany({})]);

  const [admin, ana, luis] = await User.create([
    { name: 'Administrador', email: 'admin@bungalows.pe', password: 'Admin12345', role: 'admin' },
    { name: 'Ana Torres', email: 'cliente@demo.pe', phone: '987654321', password: 'Cliente12345' },
    { name: 'Luis Quispe', email: 'luis@demo.pe', phone: '912345678', password: 'Cliente12345' },
  ]);

  const [molle, lucuma, palto, huarango] = await Bungalow.create(bungalowsData);

  await addBooking({ user: ana, bungalow: palto, startInDays: 5, nights: 3, status: 'confirmada', guests: 4 });
  await addBooking({ user: luis, bungalow: palto, startInDays: 12, nights: 2, status: 'confirmada', guests: 3 });
  await addBooking({ user: luis, bungalow: huarango, startInDays: 2, nights: 4, status: 'confirmada', guests: 6 });
  await addBooking({ user: ana, bungalow: molle, startInDays: 20, nights: 2, status: 'cancelada' });
  await addBooking({ user: ana, bungalow: lucuma, startInDays: -30, nights: 2, status: 'confirmada', guests: 3 });

  console.log('✔ Datos de ejemplo listos');
  console.log(`  Admin:   ${admin.email} / Admin12345`);
  console.log(`  Cliente: ${ana.email} / Cliente12345`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('✖ Error al sembrar datos:', err);
  await disconnectDB();
  process.exit(1);
});
