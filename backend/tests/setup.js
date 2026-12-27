process.env.NODE_ENV = 'test';
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Bungalow = require('../src/models/Bungalow');
const { addDays, formatDay, today } = require('../src/utils/dates');

async function start() {
  await connectDB();
  await mongoose.connection.db.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function stop() {
  await mongoose.connection.db.dropDatabase();
  await disconnectDB();
}

async function login(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.token;
}

async function makeUsersAndBungalow() {
  await User.create([
    { name: 'Admin', email: 'admin@test.pe', password: 'Admin12345', role: 'admin' },
    { name: 'Cliente Uno', email: 'uno@test.pe', password: 'Cliente12345' },
    { name: 'Cliente Dos', email: 'dos@test.pe', password: 'Cliente12345' },
  ]);
  const bungalow = await Bungalow.create({
    name: 'Bungaló de prueba',
    description: 'Bungaló usado en las pruebas automáticas',
    capacity: 4,
    pricePerNight: 200,
  });
  return {
    bungalow,
    admin: await login('admin@test.pe', 'Admin12345'),
    uno: await login('uno@test.pe', 'Cliente12345'),
    dos: await login('dos@test.pe', 'Cliente12345'),
  };
}

// Fecha relativa a hoy en formato AAAA-MM-DD.
const inDays = (n) => formatDay(addDays(today('America/Lima'), n));

module.exports = { app, request, start, stop, makeUsersAndBungalow, inDays };
