'use strict';

const { Router } = require('express');
const reporteController = require('../controllers/reporteController');

const router = Router();

router.get('/personas', reporteController.personas);

module.exports = router;
