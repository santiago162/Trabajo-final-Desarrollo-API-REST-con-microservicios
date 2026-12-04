'use strict';

const manejar = require('./crearControlador');
const { usuarioService } = require('../contenedor');

// Controladores de personas: sin SQL ni reglas de negocio
module.exports = {
  listar: manejar(200, () => usuarioService.listar()),
  obtener: manejar(200, (req) => usuarioService.obtener(req.params.id)),
  crear: manejar(201, (req) => usuarioService.crear(req.body)),
  actualizar: manejar(200, (req) => usuarioService.actualizar(req.params.id, req.body)),
  eliminar: manejar(200, (req) => usuarioService.eliminar(req.params.id))
};
