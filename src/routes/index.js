'use strict';

const { Router } = require('express');
const autenticar = require('../middleware/autenticacion');
const usuarioRoutes = require('./usuarioRoutes');
const telefonoRoutes = require('./telefonoRoutes');
const redSocialRoutes = require('./redSocialRoutes');
const perfilSocialRoutes = require('./perfilSocialRoutes');

const router = Router();

// Todas las rutas de la API exigen un JWT válido (correo, Google o Facebook)
router.use(autenticar);

router.use('/usuarios', usuarioRoutes);
router.use('/telefonos', telefonoRoutes);
router.use('/redes-sociales', redSocialRoutes);
router.use('/perfiles-sociales', perfilSocialRoutes);

module.exports = router;
