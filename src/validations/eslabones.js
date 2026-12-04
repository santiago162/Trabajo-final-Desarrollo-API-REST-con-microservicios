'use strict';

const { Eslabon } = require('./Eslabon');
const AppError = require('../utils/AppError');

// Si la referencia viene en el cuerpo de la petición es un dato inválido (400); si viene
// en la ruta, el recurso pedido no existe (404).
function noExiste(estadoHttp, mensaje, campo) {
  return estadoHttp === 404
    ? AppError.noEncontrado(mensaje)
    : AppError.solicitudInvalida(mensaje, [{ campo, mensaje }]);
}

// La persona (contexto.usuarioId) existe y está activa
class UsuarioActivoExiste extends Eslabon {
  #usuarios;
  #estadoHttp;

  constructor({ usuarioRepository, estadoHttp = 400 }) {
    super();
    this.#usuarios = usuarioRepository;
    this.#estadoHttp = estadoHttp;
  }

  async verificar({ usuarioId }) {
    if (!(await this.#usuarios.existeActivo(usuarioId))) {
      throw noExiste(this.#estadoHttp, `La persona con id ${usuarioId} no existe o fue eliminada`, 'usuarioId');
    }
  }
}

// La red social (contexto.redSocialId) existe
class RedSocialExiste extends Eslabon {
  #redes;
  #estadoHttp;

  constructor({ redSocialRepository, estadoHttp = 400 }) {
    super();
    this.#redes = redSocialRepository;
    this.#estadoHttp = estadoHttp;
  }

  async verificar({ redSocialId }) {
    if (!(await this.#redes.existe(redSocialId))) {
      throw noExiste(this.#estadoHttp, `La red social con id ${redSocialId} no existe`, 'redSocialId');
    }
  }
}

// Una persona no puede tener dos perfiles en la misma red social (409)
class PerfilNoDuplicado extends Eslabon {
  #perfiles;

  constructor({ perfilSocialRepository }) {
    super();
    this.#perfiles = perfilSocialRepository;
  }

  async verificar({ redSocialId, usuarioId }) {
    if (await this.#perfiles.existe(redSocialId, usuarioId)) {
      throw AppError.conflicto('La persona ya tiene un perfil en esa red social', [
        { campo: 'redSocialId', mensaje: 'Perfil duplicado para esta persona' }
      ]);
    }
  }
}

// No se puede eliminar una red social que tenga perfiles asociados (409)
class RedSocialSinPerfiles extends Eslabon {
  #redes;

  constructor({ redSocialRepository }) {
    super();
    this.#redes = redSocialRepository;
  }

  async verificar({ redSocialId }) {
    const total = await this.#redes.contarPerfiles(redSocialId);
    if (total > 0) {
      throw AppError.conflicto(`No se puede eliminar la red social porque tiene ${total} perfil(es) asociado(s)`);
    }
  }
}

// El nombre de la red social no se repite (409)
class NombreRedSocialDisponible extends Eslabon {
  #redes;

  constructor({ redSocialRepository }) {
    super();
    this.#redes = redSocialRepository;
  }

  async verificar({ nombre, excluirId = null }) {
    if (nombre && (await this.#redes.existeNombre(nombre, excluirId))) {
      throw AppError.conflicto(`Ya existe una red social llamada "${nombre}"`, [
        { campo: 'nombre', mensaje: 'Nombre de red social repetido' }
      ]);
    }
  }
}

module.exports = {
  UsuarioActivoExiste,
  RedSocialExiste,
  PerfilNoDuplicado,
  RedSocialSinPerfiles,
  NombreRedSocialDisponible
};
