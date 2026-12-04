'use strict';

const { Router } = require('express');
const redSocialController = require('../controllers/redSocialController');

const router = Router();

router.get('/', redSocialController.listar);
router.post('/', redSocialController.crear);
router.put('/:id', redSocialController.actualizar);
router.delete('/:id', redSocialController.eliminar);

module.exports = router;
