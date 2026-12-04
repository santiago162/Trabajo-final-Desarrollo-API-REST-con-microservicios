'use strict';

const AppError = require('../utils/AppError');
const PerfilSocial = require('../models/PerfilSocial');
const { idValido } = require('../utils/validadores');
const { crearCadena } = require('../validations/Eslabon');
const { UsuarioActivoExiste, RedSocialExiste, PerfilNoDuplicado } = require('../validations/eslabones');

// Reglas de negocio de los perfiles sociales (relación persona - red social)
class PerfilSocialService {
  #perfiles;
  #validarCreacion;
  #personaDeLaRuta;

  constructor({ perfilSocialRepository, usuarioRepository, redSocialRepository }) {
    this.#perfiles = perfilSocialRepository;
    // Para crear: la persona existe -> la red existe -> no hay otro perfil en esa red
    this.#validarCreacion = crearCadena(
      new UsuarioActivoExiste({ usuarioRepository }),
      new RedSocialExiste({ redSocialRepository }),
      new PerfilNoDuplicado({ perfilSocialRepository })
    );
    this.#personaDeLaRuta = crearCadena(new UsuarioActivoExiste({ usuarioRepository, estadoHttp: 404 }));
  }

  async listar() {
    return this.#perfiles.listar();
  }

  async listarPorUsuario(usuarioId) {
    const id = idValido(usuarioId, 'usuarioId');
    await this.#personaDeLaRuta.manejar({ usuarioId: id });
    return this.#perfiles.listarPorUsuario(id);
  }

  async crear(datos) {
    const perfil = PerfilSocial.crear(datos);
    await this.#validarCreacion.manejar({ usuarioId: perfil.usuarioId, redSocialId: perfil.redSocialId });
    return this.#perfiles.crear(perfil);
  }

  async #buscar(redSocialId, usuarioId) {
    const perfil = await this.#perfiles.buscar(idValido(redSocialId, 'redSocialId'), idValido(usuarioId, 'usuarioId'));
    if (!perfil) {
      throw AppError.noEncontrado(`La persona ${usuarioId} no tiene un perfil en la red social ${redSocialId}`);
    }
    return perfil;
  }

  async actualizar(redSocialId, usuarioId, datos) {
    const perfil = await this.#buscar(redSocialId, usuarioId);
    perfil.actualizarCon(datos);
    return this.#perfiles.actualizar(perfil);
  }

  async eliminar(redSocialId, usuarioId) {
    const perfil = await this.#buscar(redSocialId, usuarioId);
    await this.#perfiles.eliminar(perfil.redSocialId, perfil.usuarioId);
    return { mensaje: 'Perfil social eliminado' };
  }
}

module.exports = PerfilSocialService;
