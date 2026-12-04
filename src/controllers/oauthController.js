'use strict';

const { oauthService } = require('../contenedor');
const { enviarPagina, paginaResultadoOAuth } = require('../views/paginas');

// GET /api/auth/google y /api/auth/facebook: redirige al proveedor
function iniciar(proveedor) {
  return async function iniciarOAuth(req, res, next) {
    try {
      const url = await oauthService.iniciar(proveedor);
      res.set('Cache-Control', 'no-store').redirect(302, url);
    } catch (error) {
      next(error);
    }
  };
}

// GET /api/auth/<proveedor>/callback: vuelve del proveedor y redirige a APP_REDIRECT_URL
function callback(proveedor) {
  return async function callbackOAuth(req, res, next) {
    try {
      const url = await oauthService.completar(proveedor, req.query);
      res.set('Cache-Control', 'no-store').redirect(302, url);
    } catch (error) {
      next(error);
    }
  };
}

// POST /api/auth/oauth/token: cambia el código de un solo uso por el JWT
async function token(req, res, next) {
  try {
    const resultado = await oauthService.canjearCodigo(req.body);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/oauth/resultado: muestra el código recibido para probar sin la app.
// Navegador: página con botón para canjearlo. Cliente de API: JSON.
function resultado(req, res, next) {
  try {
    const texto = (valor, max) => (typeof valor === 'string' && valor ? valor.slice(0, max) : null);
    const codigo = texto(req.query.codigo, 200);
    const error = texto(req.query.error, 50);
    const mensaje = texto(req.query.mensaje, 300);
    const estado = codigo ? 200 : 400;

    if (req.accepts(['json', 'html']) === 'json') {
      return res.status(estado).json(
        codigo
          ? { codigo, mensaje: 'Código de un solo uso recibido. Cámbielo por el token en POST /api/auth/oauth/token (vence en 5 minutos).' }
          : { error: mensaje || 'No se recibió ningún código', detalles: error ? [{ campo: 'error', mensaje: error }] : [] }
      );
    }
    enviarPagina(res, estado, paginaResultadoOAuth({ codigo, error, mensaje }));
  } catch (err) {
    next(err);
  }
}

module.exports = { iniciar, callback, token, resultado };
