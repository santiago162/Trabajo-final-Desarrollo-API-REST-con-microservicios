'use strict';

const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

// Errores de PostgreSQL que se deben a los datos enviados (no a una falla del servidor)
const PG_DATOS_INVALIDOS = new Set(['22P02', '22001', '22003', '22007', '22008', '23502', '23514']);

// Errores de conexión: la base de datos no está disponible
const ERRORES_CONEXION = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'ETIMEDOUT',
  'EAI_AGAIN',
  '57P01',
  '57P03',
  '53300',
  '08001',
  '08006',
  '28P01',
  '3D000'
]);

function esErrorDeConexion(err) {
  return ERRORES_CONEXION.has(err.code) || /timeout exceeded when trying to connect|Connection terminated/i.test(err.message || '');
}

// Traduce cualquier error a { estado, mensaje, detalles } sin exponer datos internos
function traducir(err, req) {
  if (err instanceof AppError) {
    return { estado: err.estado, mensaje: err.message, detalles: err.detalles };
  }
  if (err.type === 'entity.parse.failed') {
    return { estado: 400, mensaje: 'El cuerpo de la petición no es un JSON válido', detalles: [] };
  }
  if (err.type === 'entity.too.large') {
    return { estado: 413, mensaje: 'El cuerpo de la petición es demasiado grande', detalles: [] };
  }
  if (err.expose && err.status >= 400 && err.status < 500) {
    return { estado: err.status, mensaje: 'La petición no es válida', detalles: [] };
  }
  if (err.code === '23505') {
    return { estado: 409, mensaje: 'Ya existe un registro con esos datos', detalles: [] };
  }
  if (err.code === '23503') {
    return req.method === 'DELETE'
      ? { estado: 409, mensaje: 'No se puede eliminar porque tiene registros relacionados', detalles: [] }
      : { estado: 400, mensaje: 'Uno de los registros referenciados no existe', detalles: [] };
  }
  if (PG_DATOS_INVALIDOS.has(err.code)) {
    return { estado: 400, mensaje: 'Los datos enviados no son válidos', detalles: [] };
  }
  if (esErrorDeConexion(err)) {
    return { estado: 503, mensaje: 'La base de datos no está disponible en este momento. Intente más tarde.', detalles: [] };
  }
  return { estado: 500, mensaje: 'Error interno del servidor', detalles: [] };
}

function rutaNoEncontrada(req, res, next) {
  next(AppError.noEncontrado(`La ruta ${req.method} ${req.path} no existe`));
}

// Manejador de errores centralizado: Express lo reconoce por sus cuatro parámetros
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, next) {
  const { estado, mensaje, detalles } = traducir(err, req);
  const contexto = { metodo: req.method, ruta: req.originalUrl.split('?')[0], estado };

  if (estado >= 500) {
    logger.error('Error al atender la petición', { ...contexto, error: err });
  } else {
    logger.warn(mensaje, contexto);
  }

  if (res.headersSent) {
    return next(err);
  }
  res.status(estado).json({ error: mensaje, detalles });
}

module.exports = { rutaNoEncontrada, manejadorErrores, traducir };
