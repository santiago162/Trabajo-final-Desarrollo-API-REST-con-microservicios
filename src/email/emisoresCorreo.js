'use strict';

const emailjs = require('@emailjs/nodejs');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

// Envío real con EmailJS (@emailjs/nodejs) desde el backend. La app móvil nunca envía
// este correo, porque el código quedaría expuesto en el cliente.
// Variables de la plantilla: to_email, to_name, codigo, enlace, minutos_codigo,
// horas_enlace y app_nombre.
class EmailJsEmisor {
  #config;
  #nombreApp;

  constructor(config, nombreApp) {
    this.#config = config;
    this.#nombreApp = nombreApp;
  }

  get configurado() {
    const { serviceId, templateId, publicKey, privateKey } = this.#config;
    return Boolean(serviceId && templateId && publicKey && privateKey);
  }

  async enviarVerificacion({ para, nombre, codigo, enlace, minutosCodigo, horasEnlace }) {
    if (!this.configurado) {
      throw AppError.noDisponible('El envío de correos no está configurado en el servidor');
    }
    try {
      await emailjs.send(
        this.#config.serviceId,
        this.#config.templateId,
        {
          to_email: para,
          to_name: nombre,
          codigo,
          enlace,
          minutos_codigo: String(minutosCodigo),
          horas_enlace: String(horasEnlace),
          app_nombre: this.#nombreApp
        },
        { publicKey: this.#config.publicKey, privateKey: this.#config.privateKey }
      );
    } catch (error) {
      // EmailJS rechaza con { status, text } (no siempre es un Error)
      logger.error('EmailJS no pudo enviar el correo de verificación', {
        estado: error?.status,
        respuesta: error?.text ?? error?.message
      });
      throw AppError.servicioExterno('No se pudo enviar el correo de verificación');
    }
  }
}

// Solo para desarrollo local sin credenciales de EmailJS: escribe el código en el log.
class ConsolaEmisor {
  async enviarVerificacion({ para, codigo, enlace }) {
    logger.warn('[DESARROLLO] Correo de verificación no enviado (EMAIL_PROVEEDOR=consola)', { para, codigo, enlace });
  }
}

// Elige el emisor según la configuración. En producción siempre se usa EmailJS.
function crearEmisorCorreo(env) {
  if (env.email.proveedor === 'consola') {
    if (!env.esProduccion) return new ConsolaEmisor();
    logger.warn('EMAIL_PROVEEDOR=consola no se permite en producción: se usará EmailJS');
  }
  return new EmailJsEmisor(env.email.emailjs, env.email.nombreApp);
}

module.exports = { crearEmisorCorreo, EmailJsEmisor, ConsolaEmisor };
