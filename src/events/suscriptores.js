'use strict';

const { EVENTOS, SUSCRIPTORES } = require('./eventos');

// Conecta los observadores con los eventos. Para añadir una reacción nueva (por ejemplo,
// un correo de bienvenida) basta con suscribirla aquí, sin tocar los servicios.
function registrarSuscriptores(eventBus, { verificacionService, logger }) {
  // Al registrarse o pedir el reenvío: generar código y enlace nuevos y enviarlos
  const enviarVerificacion = ({ cuenta }) => verificacionService.emitirYEnviar(cuenta);
  eventBus.suscribir(EVENTOS.CUENTA_REGISTRADA, SUSCRIPTORES.CORREO_VERIFICACION, enviarVerificacion);
  eventBus.suscribir(EVENTOS.VERIFICACION_SOLICITADA, SUSCRIPTORES.CORREO_VERIFICACION, enviarVerificacion);

  // Auditoría: deja constancia en el log (sin datos sensibles)
  eventBus.suscribir(EVENTOS.CUENTA_REGISTRADA, SUSCRIPTORES.AUDITORIA, ({ cuenta }) =>
    logger.info('Evento: cuenta registrada', { cuentaId: cuenta.id })
  );
  eventBus.suscribir(EVENTOS.CUENTA_VERIFICADA, SUSCRIPTORES.AUDITORIA, ({ cuentaId, medio }) =>
    logger.info('Evento: cuenta verificada', { cuentaId, medio })
  );
  eventBus.suscribir(EVENTOS.SESION_INICIADA, SUSCRIPTORES.AUDITORIA, ({ cuentaId, metodo }) =>
    logger.info('Evento: sesión iniciada', { cuentaId, metodo })
  );
}

module.exports = registrarSuscriptores;
