'use strict';

// Punto de composición: aquí se crean y conectan repositorios, servicios, estrategias y
// suscriptores. Las demás capas reciben sus dependencias y no las construyen.
const env = require('./config/env');
const Database = require('./config/database');
const logger = require('./utils/logger');

const CuentaRepository = require('./repositories/CuentaRepository');
const VerificacionRepository = require('./repositories/VerificacionRepository');
const IdentidadRepository = require('./repositories/IdentidadRepository');
const OAuthRepository = require('./repositories/OAuthRepository');

const EventBus = require('./events/EventBus');
const registrarSuscriptores = require('./events/suscriptores');
const { crearEmisorCorreo } = require('./email/emisoresCorreo');

const VerificacionService = require('./services/VerificacionService');
const AuthService = require('./services/AuthService');
const TokenService = require('./services/TokenService');
const VinculacionService = require('./services/VinculacionService');
const OAuthService = require('./services/OAuthService');

const crearFabricaEstrategias = require('./strategies/fabricaEstrategias');
const CorreoEstrategia = require('./strategies/CorreoEstrategia');
const GoogleEstrategia = require('./strategies/GoogleEstrategia');
const FacebookEstrategia = require('./strategies/FacebookEstrategia');
const { GooglePerfilAdapter, FacebookPerfilAdapter } = require('./adapters/perfilesProveedor');

const db = Database.obtener();

const cuentaRepository = new CuentaRepository(db);
const verificacionRepository = new VerificacionRepository(db);
const identidadRepository = new IdentidadRepository(db);
const oauthRepository = new OAuthRepository(db);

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

const tokenService = new TokenService(env.jwt);

const vinculacionService = new VinculacionService({ db, cuentaRepository, identidadRepository, verificacionRepository });
const dependenciasOAuth = { vinculacionService, tiempoEsperaMs: env.oauth.tiempoEsperaMs };

// Cada método de ingreso registra cómo se construye su estrategia
const fabricaEstrategias = crearFabricaEstrategias({
  correo: () => new CorreoEstrategia({ cuentaRepository }),
  google: () => new GoogleEstrategia({ config: env.google, adaptador: new GooglePerfilAdapter(), ...dependenciasOAuth }),
  facebook: () => new FacebookEstrategia({ config: env.facebook, adaptador: new FacebookPerfilAdapter(), ...dependenciasOAuth })
});

const authService = new AuthService({ cuentaRepository, eventBus, fabricaEstrategias, tokenService });
const oauthService = new OAuthService({
  fabricaEstrategias,
  oauthRepository,
  cuentaRepository,
  tokenService,
  eventBus,
  config: env.oauth
});

registrarSuscriptores(eventBus, { verificacionService, logger });

module.exports = { db, authService, verificacionService, tokenService, oauthService };
