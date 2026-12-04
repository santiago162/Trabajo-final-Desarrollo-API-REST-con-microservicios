'use strict';

const { reglas, asignarCampos } = require('../utils/validadores');

// Red social del catálogo (tabla personal_management.RED_SOCIAL), p. ej. LinkedIn
class RedSocial {
  static CAMPOS_EDITABLES = Object.freeze(['nombre', 'url']);

  #id = null;
  #nombre = null;
  #url = null;

  static crear(datos) {
    return asignarCampos(new RedSocial(), datos, RedSocial.CAMPOS_EDITABLES);
  }

  static desdeFila(fila) {
    const red = new RedSocial();
    red.id = fila.id;
    red.#nombre = fila.nombre;
    red.#url = fila.url;
    return red;
  }

  actualizarCon(datos) {
    asignarCampos(this, datos, RedSocial.CAMPOS_EDITABLES, { parcial: true });
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    this.#id = reglas.enteroPositivo(valor, 'id');
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    this.#nombre = reglas.texto(valor, 'nombre', { max: 45 });
  }

  get url() {
    return this.#url;
  }

  set url(valor) {
    this.#url = reglas.url(valor, 'url', { max: 255 });
  }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre, url: this.#url };
  }
}

module.exports = RedSocial;
