'use strict';

const { reglas, asignarCampos } = require('../utils/validadores');
const RedSocial = require('./RedSocial');

// Perfil de una persona en una red social (tabla intermedia N:M
// personal_management.PERFIL_SOCIAL, llave compuesta RED_SOCIAL_id + USUARIO_id).
class PerfilSocial {
  static CAMPOS_CREACION = Object.freeze(['redSocialId', 'usuarioId', 'urlPerfil']);
  // La llave compuesta no se edita: solo la dirección del perfil
  static CAMPOS_EDITABLES = Object.freeze(['urlPerfil']);

  #redSocialId = null;
  #usuarioId = null;
  #urlPerfil = null;
  #redSocial = null;
  #nombreUsuario = null;

  static crear(datos) {
    return asignarCampos(new PerfilSocial(), datos, PerfilSocial.CAMPOS_CREACION);
  }

  // Si la consulta trae el JOIN con RED_SOCIAL y USUARIO, se incluyen sus datos básicos
  static desdeFila(fila) {
    const perfil = new PerfilSocial();
    perfil.redSocialId = fila.red_social_id;
    perfil.usuarioId = fila.usuario_id;
    perfil.#urlPerfil = fila.url_perfil;
    if (fila.red_nombre !== undefined) {
      perfil.#redSocial = RedSocial.desdeFila({ id: fila.red_social_id, nombre: fila.red_nombre, url: fila.red_url });
    }
    if (fila.nombre_usuario !== undefined) {
      perfil.#nombreUsuario = fila.nombre_usuario;
    }
    return perfil;
  }

  actualizarCon(datos) {
    asignarCampos(this, datos, PerfilSocial.CAMPOS_EDITABLES, { parcial: true });
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  set redSocialId(valor) {
    this.#redSocialId = reglas.enteroPositivo(valor, 'redSocialId');
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    this.#usuarioId = reglas.enteroPositivo(valor, 'usuarioId');
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }

  set urlPerfil(valor) {
    this.#urlPerfil = reglas.url(valor, 'urlPerfil', { max: 255 });
  }

  get redSocial() {
    return this.#redSocial;
  }

  toJSON() {
    return {
      redSocialId: this.#redSocialId,
      usuarioId: this.#usuarioId,
      urlPerfil: this.#urlPerfil,
      ...(this.#redSocial && { redSocial: this.#redSocial.toJSON() }),
      ...(this.#nombreUsuario && { nombreUsuario: this.#nombreUsuario })
    };
  }
}

module.exports = PerfilSocial;
