'use strict';

const env = require('./config/env');
const logger = require('./utils/logger');

try {
  env.validarConfiguracion(logger);
} catch (error) {
  logger.error('No se pudo iniciar el servicio', { error });
  process.exit(1);
}

const app = require('./app');

// Un error en una petición no debe detener el servicio: se registra y se sigue atendiendo
process.on('unhandledRejection', (motivo) => {
  logger.error('Promesa rechazada sin manejar', { error: motivo });
});
process.on('uncaughtException', (error) => {
  logger.error('Excepción no capturada', { error });
});

const servidor = app.listen(env.port, () => {
  logger.info(`${env.servicio} escuchando en el puerto ${env.port} (${env.urlPublica})`);
});

let cerrando = false;
function cerrar(senal) {
  if (cerrando) return;
  cerrando = true;
  logger.info(`Señal ${senal} recibida: cerrando el servicio`);
  servidor.close(async () => {
    try {
      // La base de datos se carga solo si el servicio ya la usa
      const Database = require('./config/database');
      await Database.obtener().cerrar();
    } catch (error) {
      logger.error('Error al cerrar las conexiones', { error });
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => cerrar('SIGTERM'));
process.on('SIGINT', () => cerrar('SIGINT'));
