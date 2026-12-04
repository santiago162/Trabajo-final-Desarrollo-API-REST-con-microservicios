'use strict';

const AppError = require('../utils/AppError');

const texto = (valor) => (typeof valor === 'string' && valor.trim() ? valor.trim().replace(/\s+/g, ' ') : null);

// Persona tal como se muestra en el reporte. Se construye con los datos que entrega
// srv-gestion y los encapsula (campos privados, solo lectura): el generador de PDF no
// depende del formato JSON del otro servicio, solo de esta clase.
class PersonaReporte {
  #nombreCompleto;
  #fechaNacimiento;
  #edad;
  #ciudad;
  #telefonos;
  #perfiles;

  constructor({ nombreCompleto, fechaNacimiento, edad, ciudad, telefonos = [], perfiles = [] }) {
    this.#nombreCompleto = nombreCompleto;
    this.#fechaNacimiento = fechaNacimiento;
    this.#edad = edad;
    this.#ciudad = ciudad;
    this.#telefonos = Object.freeze(telefonos.map((t) => Object.freeze({ ...t })));
    this.#perfiles = Object.freeze(perfiles.map((p) => Object.freeze({ ...p })));
  }

  // Adapta un elemento de GET /api/usuarios de srv-gestion
  static desdeGestion(datos) {
    if (!datos || typeof datos !== 'object') {
      throw new AppError(502, 'El servicio de gestión de personal entregó una persona con formato inválido');
    }
    const nombreCompleto =
      texto(datos.nombreCompleto) ||
      [datos.primerNombre, datos.segundoNombre, datos.primerApellido, datos.segundoApellido].map(texto).filter(Boolean).join(' ') ||
      `Persona ${datos.id ?? ''}`.trim();

    const telefonos = (Array.isArray(datos.telefonos) ? datos.telefonos : []).map((t) => ({
      numero: texto(String(t?.numeroTelefono ?? '')) ?? 'Sin número',
      tipo: texto(t?.tipoTelefono) ?? 'Sin tipo',
      activo: t?.activo === true || t?.activo === 1
    }));

    const perfiles = (Array.isArray(datos.perfilesSociales) ? datos.perfilesSociales : []).map((p) => ({
      red: texto(p?.redSocial?.nombre) ?? `Red social ${p?.redSocialId ?? ''}`.trim(),
      url: texto(p?.urlPerfil) ?? 'Sin dirección'
    }));

    return new PersonaReporte({
      nombreCompleto,
      fechaNacimiento: texto(datos.fechaNacimiento)?.slice(0, 10) ?? null,
      edad: Number.isInteger(datos.edad) ? datos.edad : null,
      ciudad: texto(datos.ciudadDomicilio),
      telefonos,
      perfiles
    });
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  get edad() {
    return this.#edad;
  }

  get ciudad() {
    return this.#ciudad;
  }

  get telefonos() {
    return this.#telefonos;
  }

  get perfiles() {
    return this.#perfiles;
  }
}

module.exports = PersonaReporte;
