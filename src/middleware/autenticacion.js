'use strict';

const AppError = require('../utils/AppError');
const { tokenService } = require('../contenedor');

// Exige el encabezado Authorization: Bearer <token>. Responde 401 si falta, es falso o
// expiró. No usa cookies: así lo puede consumir la app de React Native.
function autenticar(req, res, next) {
  const [tipo, token] = (req.get('authorization') || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(AppError.noAutorizado('Falta el token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    req.cuenta = tokenService.verificar(token);
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = autenticar;
