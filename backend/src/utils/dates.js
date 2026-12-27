// Todas las fechas de reserva se guardan como medianoche UTC del día (YYYY-MM-DD),
// así una "noche" es siempre un día calendario, sin importar la zona horaria del servidor.
const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value) {
  if (typeof value !== 'string' || !ISO_DAY.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  // Rechaza fechas que no existen, como 2026-02-30.
  if (date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

function formatDay(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * DAY_MS);
}

function nightsBetween(checkIn, checkOut) {
  return Math.round((new Date(checkOut) - new Date(checkIn)) / DAY_MS);
}

function eachNight(checkIn, checkOut) {
  const nights = [];
  for (let d = new Date(checkIn); d < checkOut; d = addDays(d, 1)) nights.push(d);
  return nights;
}

// "Hoy" según la zona horaria del negocio (por defecto Lima), no la del servidor.
function today(timeZone = 'America/Lima') {
  const text = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return parseDay(text);
}

module.exports = { DAY_MS, parseDay, formatDay, addDays, nightsBetween, eachNight, today };
