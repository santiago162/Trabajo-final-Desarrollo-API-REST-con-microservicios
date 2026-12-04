'use strict';

const { reglas, asignarCampos } = require('../utils/validadores');

// Teléfono de una persona (tabla personal_management.TELEFONO).
// Tipos permitidos: Celular, Fijo, Trabajo u Otro.
class Telefono {
  static CAMPOS_EDITABLES = Object.freeze(['numeroTelefono', 'tipoTelefono', 'usuarioId', 'activo']);

  #id = null;
  #numeroTelefono = null;
  #tipoTelefono = null;
  #usuarioId = null;
  #activo = true;

  static crear(datos) {
    const telefono = new Telefono();
    // activo es opcional al crear (por defecto true)
    const campos = datos && typeof datos === 'object' && datos.activo === undefined
      ? Telefono.CAMPOS_EDITABLES.filter((c) => c !== 'activo')
      : Telefono.CAMPOS_EDITABLES;
    return asignarCampos(telefono, datos, campos);
  }

  static desdeFila(fila) {
    const telefono = new Telefono();
    telefono.id = fila.id;
    telefono.#numeroTelefono = fila.numero_telefono;
    telefono.#tipoTelefono = fila.tipo_telefono;
    telefono.usuarioId = fila.usuario_id;
    telefono.#activo = Number(fila.activo) === 1;
    return telefono;
  }

  actualizarCon(datos) {
    asignarCampos(this, datos, Telefono.CAMPOS_EDITABLES, { parcial: true });
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    this.#id = reglas.enteroPositivo(valor, 'id');
  }

  get numeroTelefono() {
    return this.#numeroTelefono;
  }

  set numeroTelefono(valor) {
    this.#numeroTelefono = reglas.telefono(valor, 'numeroTelefono');
  }

  get tipoTelefono() {
    return this.#tipoTelefono;
  }

  set tipoTelefono(valor) {
    this.#tipoTelefono = reglas.tipoTelefono(valor, 'tipoTelefono');
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    this.#usuarioId = reglas.enteroPositivo(valor, 'usuarioId');
  }

  get activo() {
    return this.#activo;
  }

  set activo(valor) {
    this.#activo = reglas.booleano(valor, 'activo');
  }

  toJSON() {
    return {
      id: this.#id,
      numeroTelefono: this.#numeroTelefono,
      tipoTelefono: this.#tipoTelefono,
      usuarioId: this.#usuarioId,
      activo: this.#activo
    };
  }
}

module.exports = Telefono;
