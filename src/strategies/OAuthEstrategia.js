'use strict';

const EstrategiaIngreso = require('./EstrategiaIngreso');
const OAuthError = require('../utils/OAuthError');
const logger = require('../utils/logger');

// Base de las estrategias OAuth 2.0 (flujo Authorization Code manejado por el backend).
// autenticar() define los pasos comunes y cada proveedor implementa los suyos:
//   1. intercambiarCodigo(): cambia el code del callback por un access token
//   2. obtenerPerfil(): pide los datos de la persona al proveedor
//   3. el adaptador (Adapter) los convierte a PerfilExterno
//   4. la vinculación crea la cuenta o la une a la que ya tiene ese correo
class OAuthEstrategia extends EstrategiaIngreso {
  #adaptador;
  #vinculacion;
  #tiempoEsperaMs;

  constructor({ adaptador, vinculacionService, tiempoEsperaMs }) {
    super();
    this.#adaptador = adaptador;
    this.#vinculacion = vinculacionService;
    this.#tiempoEsperaMs = tiempoEsperaMs;
  }

  get nombreVisible() {
    throw new Error('Cada proveedor debe definir su nombre visible');
  }

  get configurada() {
    return false;
  }

  // eslint-disable-next-line no-unused-vars
  urlAutorizacion(state) {
    throw new Error(`${this.constructor.name} no implementa urlAutorizacion()`);
  }

  // eslint-disable-next-line no-unused-vars
  async intercambiarCodigo(codigo) {
    throw new Error(`${this.constructor.name} no implementa intercambiarCodigo()`);
  }

  // eslint-disable-next-line no-unused-vars
  async obtenerPerfil(tokens) {
    throw new Error(`${this.constructor.name} no implementa obtenerPerfil()`);
  }

  async autenticar({ codigo }) {
    if (typeof codigo !== 'string' || codigo.length === 0 || codigo.length > 2048) {
      throw new OAuthError('solicitud_invalida', `${this.nombreVisible} no devolvió un código de autorización válido`);
    }
    const tokens = await this.intercambiarCodigo(codigo);
    const datos = await this.obtenerPerfil(tokens);
    const perfil = this.#adaptador.adaptar(datos);
    return this.#vinculacion.resolverCuenta(perfil);
  }

  // Llamada HTTPS al proveedor con tiempo máximo de espera. Nunca registra tokens.
  async solicitarJson(url, opciones = {}) {
    let respuesta;
    try {
      respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(this.#tiempoEsperaMs) });
    } catch (error) {
      logger.error(`${this.nombreVisible} no respondió`, { error });
      throw new OAuthError('proveedor_no_disponible', `${this.nombreVisible} no respondió. Intente de nuevo en unos minutos.`, 503);
    }

    let cuerpo = null;
    try {
      cuerpo = await respuesta.json();
    } catch {
      cuerpo = null;
    }
    if (!respuesta.ok || !cuerpo) {
      logger.warn(`${this.nombreVisible} rechazó la solicitud`, {
        estado: respuesta.status,
        motivo: cuerpo?.error?.message ?? cuerpo?.error_description ?? cuerpo?.error ?? null
      });
      throw new OAuthError(
        'proveedor_rechazo',
        `${this.nombreVisible} rechazó la solicitud de inicio de sesión. Inténtelo de nuevo.`,
        respuesta.status >= 500 ? 502 : 401
      );
    }
    return cuerpo;
  }
}

module.exports = OAuthEstrategia;
