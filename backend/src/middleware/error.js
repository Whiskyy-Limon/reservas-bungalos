const mongoose = require('mongoose');
const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

function notFound(req, _res, next) {
  next(new AppError(404, `No existe la ruta ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Revisa los datos enviados',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      message: 'Revisa los datos enviados',
      details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: 'El identificador no es válido' });
  }
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    const messages = { email: 'Ese correo ya está registrado', name: 'Ya existe un bungaló con ese nombre' };
    return res.status(409).json({ message: messages[field] || 'El registro ya existe' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'El cuerpo de la petición no es JSON válido' });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }

  console.error(err);
  return res.status(500).json({ message: 'Ocurrió un error inesperado en el servidor' });
}

module.exports = { notFound, errorHandler };
