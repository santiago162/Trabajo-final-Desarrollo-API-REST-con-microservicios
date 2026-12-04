'use strict';

// Punto de composición: arma el cliente de srv-gestion con sus decoradores, la fábrica
// de reportes y la fachada que usa el controlador.
const env = require('./config/env');
const logger = require('./utils/logger');
const GestionHttpCliente = require('./clients/GestionHttpCliente');
const { ConReintentos, ConMedicionDeTiempo } = require('./decorators/clienteGestionDecoradores');
const crearFabricaReportes = require('./reports/fabricaReportes');
const ReporteFacade = require('./services/ReporteFacade');

// Decorator: el cliente básico solo hace la petición; los decoradores le agregan
// reintentos (Render despierta servicios dormidos) y medición del tiempo de respuesta.
const clienteGestion = new ConMedicionDeTiempo(
  new ConReintentos(new GestionHttpCliente({ url: env.gestion.url, tiempoEsperaMs: env.gestion.tiempoEsperaMs }), {
    reintentos: env.gestion.reintentos,
    esperaMs: env.gestion.esperaEntreReintentosMs,
    logger
  }),
  { logger }
);

const fabricaReportes = crearFabricaReportes({ zonaHoraria: env.zonaHoraria });

const reporteFacade = new ReporteFacade({ clienteGestion, fabricaReportes, logger });

module.exports = { reporteFacade };
