'use strict';

const { Router } = require('express');
const autenticar = require('../middleware/autenticacion');
const usuarioRoutes = require('./usuarioRoutes');

const router = Router();

// Todas las rutas de la API exigen un JWT válido (correo, Google o Facebook)
router.use(autenticar);

router.use('/usuarios', usuarioRoutes);

module.exports = router;
