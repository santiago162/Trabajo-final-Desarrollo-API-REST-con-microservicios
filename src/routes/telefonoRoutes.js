'use strict';

const { Router } = require('express');
const telefonoController = require('../controllers/telefonoController');

const router = Router();

router.get('/', telefonoController.listar);
router.get('/usuario/:usuarioId', telefonoController.listarPorUsuario);
router.post('/', telefonoController.crear);
router.put('/:id', telefonoController.actualizar);
router.delete('/:id', telefonoController.eliminar);

module.exports = router;
