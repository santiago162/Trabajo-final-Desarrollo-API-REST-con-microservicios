'use strict';

const { Router } = require('express');
const authController = require('../controllers/authController');
const oauthController = require('../controllers/oauthController');
const autenticar = require('../middleware/autenticacion');

const router = Router();

// Registro y verificación del correo
router.post('/registro', authController.registro);
router.post('/verificar', authController.verificarCodigo);
router.get('/verificar', authController.verificarEnlace);
router.post('/reenviar-verificacion', authController.reenviarVerificacion);

// Inicio de sesión con correo y perfil (protegido con JWT)
router.post('/login', authController.login);
router.get('/perfil', autenticar, authController.perfil);

// OAuth 2.0 con Google y Facebook (Authorization Code)
router.get('/google', oauthController.iniciar('google'));
router.get('/google/callback', oauthController.callback('google'));
router.get('/facebook', oauthController.iniciar('facebook'));
router.get('/facebook/callback', oauthController.callback('facebook'));
router.post('/oauth/token', oauthController.token);
router.get('/oauth/resultado', oauthController.resultado);

module.exports = router;
