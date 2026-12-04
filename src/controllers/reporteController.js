'use strict';

const { reporteFacade } = require('../contenedor');
const logger = require('../utils/logger');

// GET /api/reportes/personas: descarga el PDF de las personas activas.
// El archivo se arma completo en memoria antes de responder; si algo falla se responde
// un error JSON (502/503 si srv-gestion no responde), nunca un PDF a medias.
async function personas(req, res, next) {
  try {
    const { contenido, tipoContenido, nombreArchivo, total } = await reporteFacade.generarReportePersonas({
      token: req.token,
      correo: req.cuenta.correo
    });
    logger.info('Reporte de personas generado', { cuenta: req.cuenta.id, personas: total, bytes: contenido.length });
    res
      .status(200)
      .set({
        'Content-Type': tipoContenido,
        'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
        'Content-Length': String(contenido.length),
        'Cache-Control': 'no-store'
      })
      .end(contenido);
  } catch (error) {
    next(error);
  }
}

module.exports = { personas };
