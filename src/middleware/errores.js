'use strict';

const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

// Traduce cualquier error a { estado, mensaje, detalles } sin exponer datos internos
function traducir(err) {
  if (err instanceof AppError) {
    return { estado: err.estado, mensaje: err.message, detalles: err.detalles };
  }
  if (err.type === 'entity.parse.failed') {
    return { estado: 400, mensaje: 'El cuerpo de la petición no es un JSON válido', detalles: [] };
  }
  if (err.expose && err.status >= 400 && err.status < 500) {
    return { estado: err.status, mensaje: 'La petición no es válida', detalles: [] };
  }
  return { estado: 500, mensaje: 'Error interno del servidor', detalles: [] };
}

function rutaNoEncontrada(req, res, next) {
  next(AppError.noEncontrado(`La ruta ${req.method} ${req.path} no existe`));
}

// Manejador de errores centralizado. Siempre responde JSON: nunca un PDF incompleto.
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, next) {
  const { estado, mensaje, detalles } = traducir(err);
  const contexto = { metodo: req.method, ruta: req.originalUrl.split('?')[0], estado };

  if (estado >= 500) {
    logger.error('Error al atender la petición', { ...contexto, error: err.causa ?? err });
  } else {
    logger.warn(mensaje, contexto);
  }

  if (res.headersSent) {
    return next(err);
  }
  // Si se alcanzó a preparar la descarga, se quitan sus encabezados antes del JSON
  res.removeHeader('Content-Disposition');
  res.removeHeader('Content-Length');
  res.status(estado).json({ error: mensaje, detalles });
}

module.exports = { rutaNoEncontrada, manejadorErrores, traducir };
