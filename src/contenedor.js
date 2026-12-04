'use strict';

// Punto de composición: crea los repositorios y servicios y les inyecta sus dependencias
const Database = require('./config/database');

const UsuarioRepository = require('./repositories/UsuarioRepository');
const TelefonoRepository = require('./repositories/TelefonoRepository');
const RedSocialRepository = require('./repositories/RedSocialRepository');
const PerfilSocialRepository = require('./repositories/PerfilSocialRepository');

const UsuarioService = require('./services/UsuarioService');
const TelefonoService = require('./services/TelefonoService');
const RedSocialService = require('./services/RedSocialService');
const PerfilSocialService = require('./services/PerfilSocialService');

const db = Database.obtener();

const usuarioRepository = new UsuarioRepository(db);
const telefonoRepository = new TelefonoRepository(db);
const redSocialRepository = new RedSocialRepository(db);
const perfilSocialRepository = new PerfilSocialRepository(db);

const usuarioService = new UsuarioService({ usuarioRepository, telefonoRepository, perfilSocialRepository });

const telefonoService = new TelefonoService({ telefonoRepository, usuarioRepository });
const redSocialService = new RedSocialService({ redSocialRepository });
const perfilSocialService = new PerfilSocialService({ perfilSocialRepository, usuarioRepository, redSocialRepository });

module.exports = { usuarioService, telefonoService, redSocialService, perfilSocialService };
