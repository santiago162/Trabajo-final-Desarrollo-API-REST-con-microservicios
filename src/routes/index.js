'use strict';

const { Router } = require('express');
const autenticar = require('../middleware/autenticacion');
const reporteRoutes = require('./reporteRoutes');

const router = Router();

// Los reportes exigen un JWT válido emitido por srv-autenticacion
router.use(autenticar);

router.use('/reportes', reporteRoutes);

module.exports = router;
