'use strict';

const manejar = require('./crearControlador');
const { redSocialService } = require('../contenedor');

module.exports = {
  listar: manejar(200, () => redSocialService.listar()),
  crear: manejar(201, (req) => redSocialService.crear(req.body)),
  actualizar: manejar(200, (req) => redSocialService.actualizar(req.params.id, req.body)),
  eliminar: manejar(200, (req) => redSocialService.eliminar(req.params.id))
};
