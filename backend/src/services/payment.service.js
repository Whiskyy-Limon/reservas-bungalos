const crypto = require('crypto');

// Pasarela de pago SIMULADA. No cobra dinero ni se conecta a ningún banco.
// Tarjetas de prueba:
//   4242 4242 4242 4242 -> aprobada
//   4000 0000 0000 0002 -> rechazada por el banco
//   4000 0000 0000 9995 -> fondos insuficientes
// Cualquier otro número que pase la validación de Luhn también se aprueba.
const DECLINED_CARDS = {
  '4000000000000002': 'Tarjeta rechazada por el banco (simulado)',
  '4000000000009995': 'Fondos insuficientes (simulado)',
};

function luhnValid(number) {
  let sum = 0;
  let double = false;
  for (let i = number.length - 1; i >= 0; i -= 1) {
    let digit = Number(number[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function detectBrand(number) {
  if (/^4/.test(number)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(number)) return 'Mastercard';
  if (/^3[47]/.test(number)) return 'American Express';
  if (/^(36|38|30[0-5])/.test(number)) return 'Diners Club';
  return 'Tarjeta';
}

function isExpired(expiry, now = new Date()) {
  const [mm, yy] = expiry.split('/').map(Number);
  // La tarjeta vale hasta el último día de su mes de vencimiento.
  const endOfMonth = new Date(Date.UTC(2000 + yy, mm, 1));
  return endOfMonth <= now;
}

function validateCard({ cardNumber, cardName, expiry, cvv }) {
  const number = String(cardNumber || '').replace(/[\s-]/g, '');
  const errors = [];
  if (!/^\d{13,19}$/.test(number) || !luhnValid(number)) errors.push('El número de tarjeta no es válido');
  if (!cardName || String(cardName).trim().length < 3) errors.push('Escribe el nombre como aparece en la tarjeta');
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(String(expiry || ''))) errors.push('La fecha de vencimiento debe tener el formato MM/AA');
  else if (isExpired(expiry)) errors.push('La tarjeta está vencida');
  if (!/^\d{3,4}$/.test(String(cvv || ''))) errors.push('El CVV debe tener 3 o 4 dígitos');
  return { number, errors };
}

async function charge(card, amount) {
  const { number, errors } = validateCard(card);
  if (errors.length) return { approved: false, reason: errors[0], invalid: true };

  // Pequeña espera para simular la respuesta de una pasarela.
  if (process.env.NODE_ENV !== 'test') await new Promise((r) => setTimeout(r, 600));

  const base = { brand: detectBrand(number), last4: number.slice(-4), amount };
  if (DECLINED_CARDS[number]) return { ...base, approved: false, reason: DECLINED_CARDS[number] };

  return {
    ...base,
    approved: true,
    transactionId: `SIM-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
  };
}

module.exports = { charge, validateCard, luhnValid, detectBrand };
