'use strict';

const manejar = require('./crearControlador');
const { perfilSocialService } = require('../contenedor');

module.exports = {
  listar: manejar(200, () => perfilSocialService.listar()),
  listarPorUsuario: manejar(200, (req) => perfilSocialService.listarPorUsuario(req.params.usuarioId)),
  crear: manejar(201, (req) => perfilSocialService.crear(req.body)),
  actualizar: manejar(200, (req) =>
    perfilSocialService.actualizar(req.params.redSocialId, req.params.usuarioId, req.body)
  ),
  eliminar: manejar(200, (req) => perfilSocialService.eliminar(req.params.redSocialId, req.params.usuarioId))
};
