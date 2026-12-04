'use strict';

// Configuración del microservicio desde variables de entorno: en local desde .env
// (process.loadEnvFile, Node >= 20.12) y en Render/Vercel desde el panel.
// Este servicio no tiene base de datos: pide los datos a srv-gestion por HTTPS.
try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: se usan las variables que ya tenga el proceso (despliegue).
}

function texto(nombre, porDefecto = '') {
  const valor = process.env[nombre];
  return valor === undefined || valor.trim() === '' ? porDefecto : valor.trim();
}

function entero(nombre, porDefecto, { minimo = 1 } = {}) {
  const valor = Number.parseInt(texto(nombre), 10);
  return Number.isInteger(valor) && valor >= minimo ? valor : porDefecto;
}

const env = {
  servicio: 'srv-reportes',
  version: '1.0.0',
  nodeEnv: texto('NODE_ENV', 'development'),
  esProduccion: texto('NODE_ENV') === 'production',
  port: entero('PORT', entero('SERVER_PORT', 3002)),
  corsOrigins: texto('CORS_ORIGINS', '*')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean),
  zonaHoraria: texto('ZONA_HORARIA', 'America/Bogota'),

  // Dirección pública de srv-gestion. Render suspende los servicios gratuitos tras
  // 15 minutos sin tráfico y tardan cerca de un minuto en volver: de ahí la espera larga.
  gestion: Object.freeze({
    url: texto('GESTION_URL', 'http://localhost:3000').replace(/\/+$/, ''),
    tiempoEsperaMs: entero('GESTION_TIMEOUT_MS', 70000),
    reintentos: entero('GESTION_REINTENTOS', 2, { minimo: 0 }),
    esperaEntreReintentosMs: entero('GESTION_ESPERA_REINTENTO_MS', 1500)
  }),

  // Mismo JWT_SECRET que srv-autenticacion: aquí solo se verifica el token
  jwt: Object.freeze({
    secreto: texto('JWT_SECRET'),
    emisor: 'srv-autenticacion'
  })
};

function validarConfiguracion(logger) {
  if (!env.jwt.secreto) {
    throw new Error('Falta la variable de entorno obligatoria JWT_SECRET');
  }
  if (env.jwt.secreto.length < 32) {
    logger.warn('JWT_SECRET es corto: use al menos 32 caracteres aleatorios');
  }
  try {
    new URL(env.gestion.url);
  } catch {
    throw new Error(`GESTION_URL no es una dirección válida: ${env.gestion.url}`);
  }
  if (env.esProduccion && !env.gestion.url.startsWith('https://')) {
    logger.warn('GESTION_URL debería usar https:// en producción');
  }
  try {
    new Intl.DateTimeFormat('es-CO', { timeZone: env.zonaHoraria });
  } catch {
    throw new Error(`ZONA_HORARIA no es válida: ${env.zonaHoraria}`);
  }
}

env.validarConfiguracion = validarConfiguracion;
module.exports = Object.freeze(env);
