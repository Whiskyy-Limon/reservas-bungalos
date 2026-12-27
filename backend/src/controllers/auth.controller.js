const { z } = require('zod');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../middleware/auth');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Escribe tu nombre').max(80),
  email: z.string().trim().toLowerCase().email('Correo no válido'),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(72),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo no válido'),
  password: z.string().min(1, 'Escribe tu contraseña'),
});

async function register(req, res) {
  // El rol nunca viene del cliente: toda cuenta nueva es "cliente".
  const { name, email, phone, password } = req.body;
  const user = await User.create({ name, email, phone, password, role: 'cliente' });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
}

async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.checkPassword(req.body.password))) {
    throw new AppError(401, 'Correo o contraseña incorrectos');
  }
  res.json({ token: signToken(user), user: user.toPublic() });
}

async function me(req, res) {
  res.json({ user: req.user.toPublic() });
}

module.exports = { register, login, me, registerSchema, loginSchema };
