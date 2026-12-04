'use strict';

// Error de la aplicación con el código HTTP que le corresponde. Los servicios lanzan
// AppError y el manejador central (middlewares/errores.js) lo convierte en la respuesta
// uniforme { "error": "mensaje", "detalles": [] }.
class AppError extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.name = 'AppError';
    this.estado = estado;
    this.detalles = detalles;
  }

  static solicitudInvalida(mensaje, detalles = []) {
    return new AppError(400, mensaje, detalles);
  }

  // detalles: [{ campo, mensaje }]
  static validacion(detalles) {
    return new AppError(400, 'Los datos enviados no son válidos', detalles);
  }

  static noAutorizado(mensaje = 'No autorizado') {
    return new AppError(401, mensaje);
  }

  static prohibido(mensaje = 'Acceso denegado') {
    return new AppError(403, mensaje);
  }

  static noEncontrado(mensaje = 'Recurso no encontrado') {
    return new AppError(404, mensaje);
  }

  static conflicto(mensaje, detalles = []) {
    return new AppError(409, mensaje, detalles);
  }

  static demasiadasSolicitudes(mensaje) {
    return new AppError(429, mensaje);
  }

  static servicioExterno(mensaje) {
    return new AppError(502, mensaje);
  }

  static noDisponible(mensaje) {
    return new AppError(503, mensaje);
  }
}

module.exports = AppError;
