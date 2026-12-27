const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'Necesitas iniciar sesión');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, 'Tu sesión no es válida o expiró. Inicia sesión otra vez');
  }

  // Se vuelve a leer el usuario para respetar cambios de rol o cuentas eliminadas.
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'La cuenta ya no existe');
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, 'No tienes permiso para esta acción');
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole };

// Igual que requireAuth, pero deja pasar a visitantes sin sesión.
async function optionalAuth(req, res, next) {
  if (!req.headers.authorization) return next();
  try {
    await requireAuth(req, res, () => {});
  } catch {
    req.user = undefined;
  }
  return next();
}

module.exports.optionalAuth = optionalAuth;
