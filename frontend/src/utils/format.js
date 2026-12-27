const money = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });

export const formatMoney = (value) => money.format(value || 0);

// Las fechas viajan como "AAAA-MM-DD"; se muestran sin desfases de zona horaria.
export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '';
  const iso = typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es-PE', { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function toISO(date) {
  return date.toISOString().slice(0, 10);
}

export function todayISO() {
  const now = new Date();
  return toISO(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

export function addDaysISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISO(new Date(Date.UTC(y, m - 1, d + days)));
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  return Math.round((new Date(`${checkOut}T00:00:00Z`) - new Date(`${checkIn}T00:00:00Z`)) / 86400000);
}

export const STATUS_LABELS = {
  pendiente: 'Pendiente de pago',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
};

export const PAYMENT_LABELS = {
  pendiente: 'Sin pagar',
  pagado: 'Pagado',
  fallido: 'Pago rechazado',
  reembolsado: 'Reembolsado',
};
