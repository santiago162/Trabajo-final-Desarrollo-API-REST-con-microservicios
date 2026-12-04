'use strict';

const { Router } = require('express');
const authController = require('../controllers/authController');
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

module.exports = router;
