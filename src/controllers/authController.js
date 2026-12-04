'use strict';

const AppError = require('../utils/AppError');
const { authService, verificacionService } = require('../contenedor');
const { enviarPagina, paginaMensaje } = require('../views/paginas');

// Controladores: traducen HTTP <-> servicios. No contienen SQL ni reglas de negocio;
// cualquier error pasa al manejador central con next(error).

async function registro(req, res, next) {
  try {
    const resultado = await authService.registrar(req.body);
    res.status(201).json(resultado);
  } catch (error) {
    next(error);
  }
}

async function verificarCodigo(req, res, next) {
  try {
    const resultado = await verificacionService.verificarCodigo(req.body);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

// El enlace del correo se abre en un navegador: si lo pide un navegador se responde una
// página; si lo pide un cliente de API (Postman, la app), JSON.
async function verificarEnlace(req, res, next) {
  const quiereHtml = req.accepts(['json', 'html']) === 'html';
  try {
    const resultado = await verificacionService.verificarEnlace(req.query);
    if (quiereHtml) {
      return enviarPagina(res, 200, paginaMensaje({ titulo: 'Cuenta verificada', mensaje: resultado.mensaje, exito: true }));
    }
    res.status(200).json(resultado);
  } catch (error) {
    if (quiereHtml && error instanceof AppError && error.estado < 500) {
      return enviarPagina(res, error.estado, paginaMensaje({ titulo: 'No se pudo verificar la cuenta', mensaje: error.message, exito: false }));
    }
    next(error);
  }
}

async function reenviarVerificacion(req, res, next) {
  try {
    const resultado = await verificacionService.reenviar(req.body);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const resultado = await authService.iniciarSesion(req.body);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

async function perfil(req, res, next) {
  try {
    const cuenta = await authService.perfil(req.cuenta.id);
    res.status(200).json(cuenta);
  } catch (error) {
    next(error);
  }
}

module.exports = { registro, verificarCodigo, verificarEnlace, reenviarVerificacion, login, perfil };
