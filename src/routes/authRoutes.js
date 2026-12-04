'use strict';

const { Router } = require('express');
const authController = require('../controllers/authController');

const router = Router();

// Registro y verificación del correo
router.post('/registro', authController.registro);
router.post('/verificar', authController.verificarCodigo);
router.get('/verificar', authController.verificarEnlace);
router.post('/reenviar-verificacion', authController.reenviarVerificacion);

module.exports = router;
