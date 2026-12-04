'use strict';

const logger = require('../utils/logger');

// Registra método, ruta, código de respuesta y duración de cada petición.
// No registra cuerpos ni parámetros de consulta: pueden traer contraseñas o códigos.
function registroPeticiones(req, res, next) {
  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
    logger.info(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${ms.toFixed(1)} ms`);
  });
  next();
}

module.exports = registroPeticiones;
