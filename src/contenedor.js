'use strict';

// Punto de composición: aquí se crean y conectan repositorios, servicios, estrategias y
// suscriptores. Las demás capas reciben sus dependencias y no las construyen.
const env = require('./config/env');
const Database = require('./config/database');
const logger = require('./utils/logger');

const CuentaRepository = require('./repositories/CuentaRepository');
const VerificacionRepository = require('./repositories/VerificacionRepository');

const EventBus = require('./events/EventBus');
const registrarSuscriptores = require('./events/suscriptores');
const { crearEmisorCorreo } = require('./email/emisoresCorreo');

const VerificacionService = require('./services/VerificacionService');
const AuthService = require('./services/AuthService');

const db = Database.obtener();

const cuentaRepository = new CuentaRepository(db);
const verificacionRepository = new VerificacionRepository(db);

const eventBus = new EventBus(logger);

const verificacionService = new VerificacionService({
  cuentaRepository,
  verificacionRepository,
  emisorCorreo: crearEmisorCorreo(env),
  db,
  eventBus,
  config: env.verificacion,
  urlPublica: env.urlPublica
});

const authService = new AuthService({ cuentaRepository, eventBus });

registrarSuscriptores(eventBus, { verificacionService, logger });

module.exports = { db, authService, verificacionService };
