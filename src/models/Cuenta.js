'use strict';

const { reglas } = require('../utils/validadores');
const { verificarContrasena } = require('../utils/seguridad');

// Cuenta con la que una persona inicia sesión (correo, Google o Facebook).
// Encapsulamiento: los campos son privados (#) y cada setter valida. El hash de la
// contraseña no tiene getter: solo se puede comparar con coincideContrasena(), así que
// nunca sale del objeto ni llega a una respuesta.
class Cuenta {
  #id = null;
  #correo = null;
  #nombre = null;
  #passwordHash = null;
  #verificada = false;
  #creadaEn = null;
  #proveedores = [];

  constructor({ id = null, correo, nombre, passwordHash = null, verificada = false, creadaEn = null, proveedores = [] }) {
    if (id !== null) this.id = id;
    this.correo = correo;
    this.nombre = nombre;
    this.#passwordHash = passwordHash || null;
    this.#verificada = verificada === true;
    this.#creadaEn = creadaEn;
    this.proveedores = proveedores;
  }

  // Construye la cuenta a partir de una fila de authentication.CUENTA
  static desdeFila(fila, proveedores = []) {
    return new Cuenta({
      id: fila.id,
      correo: fila.correo,
      nombre: fila.nombre,
      passwordHash: fila.password,
      verificada: fila.verificada,
      creadaEn: fila.creada_en,
      proveedores
    });
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    this.#id = reglas.enteroPositivo(valor, 'id');
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    this.#correo = reglas.correo(valor);
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    this.#nombre = reglas.texto(valor, 'nombre', { max: 100 });
  }

  get verificada() {
    return this.#verificada;
  }

  get proveedores() {
    return [...this.#proveedores];
  }

  set proveedores(lista) {
    this.#proveedores = Array.isArray(lista) ? lista.filter((p) => p === 'google' || p === 'facebook') : [];
  }

  tieneContrasena() {
    return this.#passwordHash !== null;
  }

  async coincideContrasena(contrasena) {
    if (!this.#passwordHash) return false;
    return verificarContrasena(contrasena, this.#passwordHash);
  }

  // Datos públicos de la cuenta: sin contraseña, hashes ni códigos
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      proveedores: this.proveedores,
      tieneContrasena: this.tieneContrasena(),
      creadaEn: this.#creadaEn
    };
  }
}

module.exports = Cuenta;
