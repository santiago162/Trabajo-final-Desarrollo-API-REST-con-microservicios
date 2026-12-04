'use strict';

const env = require('../config/env');
const AppError = require('../utils/AppError');
const Database = require('../config/database');
const logger = require('../utils/logger');

// GET /: confirma que el servicio está activo (no depende de la base de datos)
function estado(req, res) {
  res.json({
    servicio: env.servicio,
    mensaje: 'Servicio de gestión de personal activo',
    version: env.version,
    fecha: new Date().toISOString()
  });
}

// GET /salud: comprueba además la conexión con PostgreSQL
async function salud(req, res, next) {
  try {
    await Database.obtener().verificarConexion();
    res.json({ servicio: env.servicio, estado: 'ok', baseDeDatos: 'conectada' });
  } catch (error) {
    logger.error('Falló la comprobación de la base de datos', { error });
    next(AppError.noDisponible('La base de datos no está disponible en este momento'));
  }
}

module.exports = { estado, salud };
