const { luhnValid, detectBrand, validateCard } = require('../src/services/payment.service');

describe('Pasarela simulada', () => {
  test('valida números con el algoritmo de Luhn', () => {
    expect(luhnValid('4242424242424242')).toBe(true);
    expect(luhnValid('4242424242424241')).toBe(false);
  });

  test('detecta la marca de la tarjeta', () => {
    expect(detectBrand('4242424242424242')).toBe('Visa');
    expect(detectBrand('5555555555554444')).toBe('Mastercard');
    expect(detectBrand('378282246310005')).toBe('American Express');
  });

  test('rechaza tarjetas vencidas y CVV inválido', () => {
    const { errors } = validateCard({ cardNumber: '4242424242424242', cardName: 'Ana', expiry: '01/20', cvv: '12' });
    expect(errors).toContain('La tarjeta está vencida');
    expect(errors).toContain('El CVV debe tener 3 o 4 dígitos');
  });
});
