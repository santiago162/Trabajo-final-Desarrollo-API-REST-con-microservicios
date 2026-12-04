'use strict';

const OAuthError = require('../utils/OAuthError');
const { reglas, ErrorCampo } = require('../utils/validadores');

const NOMBRES = Object.freeze({ google: 'Google', facebook: 'Facebook' });

// Perfil de una persona según un proveedor externo, en un formato común para Google y
// Facebook (lo construyen los adaptadores). Valida lo indispensable: sin correo no se
// puede crear ni vincular la cuenta, así que se responde un error claro.
class PerfilExterno {
  #proveedor;
  #proveedorId;
  #correo;
  #nombre;

  constructor({ proveedor, proveedorId, correo, nombre, correoVerificado }) {
    if (!NOMBRES[proveedor]) throw new Error(`Proveedor no soportado: ${proveedor}`);
    this.#proveedor = proveedor;

    if (proveedorId === undefined || proveedorId === null || String(proveedorId).trim() === '') {
      throw new OAuthError('perfil_incompleto', `${NOMBRES[proveedor]} no entregó el identificador de la cuenta`, 502);
    }
    this.#proveedorId = String(proveedorId).slice(0, 255);

    if (!correo) {
      throw new OAuthError(
        'sin_correo',
        `${NOMBRES[proveedor]} no entregó un correo electrónico. Autorice el permiso de correo o use otro método de ingreso.`
      );
    }
    try {
      this.#correo = reglas.correo(correo);
    } catch (error) {
      if (!(error instanceof ErrorCampo)) throw error;
      throw new OAuthError('sin_correo', `El correo entregado por ${NOMBRES[proveedor]} no es válido`);
    }
    if (!correoVerificado) {
      throw new OAuthError('correo_no_verificado', `El correo de su cuenta de ${NOMBRES[proveedor]} no está verificado`);
    }

    const nombreLimpio = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ').slice(0, 100) : '';
    this.#nombre = nombreLimpio || this.#correo.split('@')[0].slice(0, 100);
  }

  get proveedor() {
    return this.#proveedor;
  }

  get proveedorId() {
    return this.#proveedorId;
  }

  get correo() {
    return this.#correo;
  }

  get nombre() {
    return this.#nombre;
  }

  get nombreProveedor() {
    return NOMBRES[this.#proveedor];
  }
}

module.exports = PerfilExterno;
