'use strict';

const { Router } = require('express');
const perfilSocialController = require('../controllers/perfilSocialController');

const router = Router();

router.get('/', perfilSocialController.listar);
router.get('/usuario/:usuarioId', perfilSocialController.listarPorUsuario);
router.post('/', perfilSocialController.crear);
// Llave compuesta: red social + persona
router.put('/:redSocialId/:usuarioId', perfilSocialController.actualizar);
router.delete('/:redSocialId/:usuarioId', perfilSocialController.eliminar);

module.exports = router;
