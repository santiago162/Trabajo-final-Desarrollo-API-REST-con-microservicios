'use strict';

const env = require('../config/env');
const logger = require('../utils/logger');

// GET /: confirma que el servicio está activo
function estado(req, res) {
  res.json({
    servicio: env.servicio,
    mensaje: 'Servicio de reportes activo',
    version: env.version,
    fecha: new Date().toISOString()
  });
}

// GET /salud: comprueba además que srv-gestion responda (sin token, a su GET /)
async function salud(req, res) {
  try {
    const respuesta = await fetch(`${env.gestion.url}/`, { signal: AbortSignal.timeout(env.gestion.tiempoEsperaMs) });
    const ok = respuesta.ok;
    res.status(ok ? 200 : 503).json({ servicio: env.servicio, estado: ok ? 'ok' : 'degradado', gestion: ok ? 'disponible' : 'no disponible' });
  } catch (error) {
    logger.warn('srv-gestion no respondió a la comprobación de salud', { motivo: error.message });
    res.status(503).json({ error: 'El servicio de gestión de personal no responde', detalles: [] });
  }
}

module.exports = { estado, salud };
