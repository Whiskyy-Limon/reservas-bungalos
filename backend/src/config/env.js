require('dotenv').config();

const isTest = process.env.NODE_ENV === 'test';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest,
  port: Number(process.env.PORT) || 4000,
  mongoUri: isTest
    ? process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/reservas_bungalos_test'
    : process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/reservas_bungalos',
  jwtSecret: process.env.JWT_SECRET || (isTest ? 'secreto-de-pruebas' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  timeZone: process.env.ZONA_HORARIA || 'America/Lima',
  holdMinutes: Number(process.env.MINUTOS_PARA_PAGAR) || 15,
  minDaysToCancel: Number(process.env.DIAS_MINIMOS_PARA_CANCELAR) || 2,
  maxNights: Number(process.env.MAX_NOCHES_POR_RESERVA) || 30,
  maxDaysAhead: 365,
};

if (!env.jwtSecret) {
  // Sin secreto no se pueden firmar tokens de forma segura.
  throw new Error('Falta JWT_SECRET en el archivo .env (mira .env.example)');
}

module.exports = env;
