'use strict';

const AppError = require('../utils/AppError');
const RedSocial = require('../models/RedSocial');
const { idValido } = require('../utils/validadores');
const { crearCadena } = require('../validations/Eslabon');
const { RedSocialExiste, RedSocialSinPerfiles, NombreRedSocialDisponible } = require('../validations/eslabones');

// Reglas de negocio del catálogo de redes sociales
class RedSocialService {
  #redes;
  #validarNombre;
  #validarEliminacion;

  constructor({ redSocialRepository }) {
    this.#redes = redSocialRepository;
    this.#validarNombre = crearCadena(new NombreRedSocialDisponible({ redSocialRepository }));
    // Para eliminar: la red existe (404) -> no tiene perfiles asociados (409)
    this.#validarEliminacion = crearCadena(
      new RedSocialExiste({ redSocialRepository, estadoHttp: 404 }),
      new RedSocialSinPerfiles({ redSocialRepository })
    );
  }

  async listar() {
    return this.#redes.listar();
  }

  async crear(datos) {
    const red = RedSocial.crear(datos);
    await this.#validarNombre.manejar({ nombre: red.nombre });
    return this.#redes.crear(red);
  }

  async actualizar(id, datos) {
    const red = await this.#redes.buscarPorId(idValido(id));
    if (!red) throw AppError.noEncontrado(`La red social con id ${id} no existe`);
    red.actualizarCon(datos);
    await this.#validarNombre.manejar({ nombre: red.nombre, excluirId: red.id });
    return this.#redes.actualizar(red);
  }

  async eliminar(id) {
    const redSocialId = idValido(id);
    await this.#validarEliminacion.manejar({ redSocialId });
    await this.#redes.eliminar(redSocialId);
    return { mensaje: 'Red social eliminada' };
  }
}

module.exports = RedSocialService;
