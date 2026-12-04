'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');

// Este servicio verifica por sí mismo el JWT que emitió srv-autenticacion (mismo
// JWT_SECRET, algoritmo HS256 y emisor). Responde 401 si falta, es falso o expiró.
// Guarda el token para reenviarlo a srv-gestion al pedir los datos del reporte.
function autenticar(req, res, next) {
  const [tipo, token] = (req.get('authorization') || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(AppError.noAutorizado('Falta el token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const datos = jwt.verify(token, env.jwt.secreto, { algorithms: ['HS256'], issuer: env.jwt.emisor });
    if (!datos.sub || !datos.correo) {
      return next(AppError.noAutorizado('El token no es válido'));
    }
    req.cuenta = { id: Number(datos.sub), correo: datos.correo, metodo: datos.metodo };
    req.token = token;
    next();
  } catch (error) {
    next(AppError.noAutorizado(error.name === 'TokenExpiredError' ? 'El token expiró. Inicie sesión de nuevo' : 'El token no es válido'));
  }
}

module.exports = autenticar;
