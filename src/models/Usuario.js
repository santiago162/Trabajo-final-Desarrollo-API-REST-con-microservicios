'use strict';

const { reglas, asignarCampos, hoy } = require('../utils/validadores');

// Persona registrada en la organización (tabla personal_management.USUARIO). Es distinta
// de las cuentas que inician sesión (esas viven en srv-autenticacion).
// Encapsulamiento: campos privados (#) y setters que validan; la edad no se asigna, se
// calcula a partir de la fecha de nacimiento, y el estado solo lo cambia el servidor.
class Usuario {
  static CAMPOS_EDITABLES = Object.freeze([
    'primerNombre',
    'segundoNombre',
    'primerApellido',
    'segundoApellido',
    'fechaNacimiento',
    'ciudadDomicilio'
  ]);

  #id = null;
  #primerNombre = null;
  #segundoNombre = null;
  #primerApellido = null;
  #segundoApellido = null;
  #fechaNacimiento = null;
  #ciudadDomicilio = null;
  #estado = 1;
  #telefonos = [];
  #perfilesSociales = [];

  // Desde lo que envía el cliente: solo los campos editables (edad y estado se ignoran)
  static crear(datos) {
    return asignarCampos(new Usuario(), datos, Usuario.CAMPOS_EDITABLES);
  }

  // Desde una fila de PostgreSQL
  static desdeFila(fila) {
    const usuario = new Usuario();
    usuario.id = fila.id;
    usuario.primerNombre = fila.primer_nombre;
    usuario.segundoNombre = fila.segundo_nombre;
    usuario.primerApellido = fila.primer_apellido;
    usuario.segundoApellido = fila.segundo_apellido;
    usuario.#fechaNacimiento = String(fila.fecha_nacimiento).slice(0, 10);
    usuario.ciudadDomicilio = fila.ciudad_domicilio;
    usuario.#estado = Number(fila.estado);
    return usuario;
  }

  // PUT: aplica solo los campos enviados, validándolos
  actualizarCon(datos) {
    asignarCampos(this, datos, Usuario.CAMPOS_EDITABLES, { parcial: true });
  }

  get id() {
    return this.#id;
  }

  set id(valor) {
    this.#id = reglas.enteroPositivo(valor, 'id');
  }

  get primerNombre() {
    return this.#primerNombre;
  }

  set primerNombre(valor) {
    this.#primerNombre = reglas.texto(valor, 'primerNombre', { max: 45 });
  }

  get segundoNombre() {
    return this.#segundoNombre;
  }

  set segundoNombre(valor) {
    this.#segundoNombre = reglas.texto(valor, 'segundoNombre', { max: 45, requerido: false });
  }

  get primerApellido() {
    return this.#primerApellido;
  }

  set primerApellido(valor) {
    this.#primerApellido = reglas.texto(valor, 'primerApellido', { max: 45 });
  }

  get segundoApellido() {
    return this.#segundoApellido;
  }

  set segundoApellido(valor) {
    this.#segundoApellido = reglas.texto(valor, 'segundoApellido', { max: 45, requerido: false });
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  // Fecha real y no futura
  set fechaNacimiento(valor) {
    this.#fechaNacimiento = reglas.fecha(valor, 'fechaNacimiento', { noFutura: true });
  }

  get ciudadDomicilio() {
    return this.#ciudadDomicilio;
  }

  set ciudadDomicilio(valor) {
    this.#ciudadDomicilio = reglas.texto(valor, 'ciudadDomicilio', { max: 45 });
  }

  // Solo lectura: lo controla el servidor (1 = activa, 0 = eliminada)
  get estado() {
    return this.#estado;
  }

  // Atributo derivado: años cumplidos a la fecha de hoy
  get edad() {
    if (!this.#fechaNacimiento) return null;
    const [anioN, mesN, diaN] = this.#fechaNacimiento.split('-').map(Number);
    const [anioH, mesH, diaH] = hoy().split('-').map(Number);
    let edad = anioH - anioN;
    if (mesH < mesN || (mesH === mesN && diaH < diaN)) edad -= 1;
    return edad;
  }

  get nombreCompleto() {
    return [this.#primerNombre, this.#segundoNombre, this.#primerApellido, this.#segundoApellido].filter(Boolean).join(' ');
  }

  get telefonos() {
    return [...this.#telefonos];
  }

  get perfilesSociales() {
    return [...this.#perfilesSociales];
  }

  agregarTelefono(telefono) {
    this.#telefonos.push(telefono);
  }

  agregarPerfilSocial(perfil) {
    this.#perfilesSociales.push(perfil);
  }

  toJSON() {
    return {
      id: this.#id,
      primerNombre: this.#primerNombre,
      segundoNombre: this.#segundoNombre,
      primerApellido: this.#primerApellido,
      segundoApellido: this.#segundoApellido,
      nombreCompleto: this.nombreCompleto,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudadDomicilio: this.#ciudadDomicilio,
      estado: this.#estado,
      telefonos: this.#telefonos.map((t) => t.toJSON()),
      perfilesSociales: this.#perfilesSociales.map((p) => p.toJSON())
    };
  }
}

module.exports = Usuario;
