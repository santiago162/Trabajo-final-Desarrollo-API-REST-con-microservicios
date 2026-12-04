'use strict';

const AppError = require('./AppError');

// Error del flujo OAuth con un código corto y estable (cancelado, sin_correo,
// state_invalido...) que viaja a APP_REDIRECT_URL para que la app muestre un mensaje.
class OAuthError extends AppError {
  constructor(codigo, mensaje, estado = 400) {
    super(estado, mensaje);
    this.name = 'OAuthError';
    this.codigo = codigo;
  }
}

module.exports = OAuthError;
