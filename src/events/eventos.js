'use strict';

// Nombres de los eventos del dominio y de los suscriptores que se consultan por nombre
const EVENTOS = Object.freeze({
  CUENTA_REGISTRADA: 'cuenta.registrada',
  VERIFICACION_SOLICITADA: 'verificacion.solicitada',
  CUENTA_VERIFICADA: 'cuenta.verificada',
  SESION_INICIADA: 'sesion.iniciada'
});

const SUSCRIPTORES = Object.freeze({
  CORREO_VERIFICACION: 'correo-verificacion',
  AUDITORIA: 'auditoria'
});

module.exports = { EVENTOS, SUSCRIPTORES };
