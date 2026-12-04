'use strict';

const manejar = require('./crearControlador');
const { telefonoService } = require('../contenedor');

module.exports = {
  listar: manejar(200, () => telefonoService.listar()),
  listarPorUsuario: manejar(200, (req) => telefonoService.listarPorUsuario(req.params.usuarioId)),
  crear: manejar(201, (req) => telefonoService.crear(req.body)),
  actualizar: manejar(200, (req) => telefonoService.actualizar(req.params.id, req.body)),
  eliminar: manejar(200, (req) => telefonoService.eliminar(req.params.id))
};
