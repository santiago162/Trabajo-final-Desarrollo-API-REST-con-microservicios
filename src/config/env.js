'use strict';

// Configuración del microservicio desde variables de entorno: en local desde .env
// (process.loadEnvFile, Node >= 20.12) y en Render/Vercel desde el panel.
try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: se usan las variables que ya tenga el proceso (despliegue).
}

function texto(nombre, porDefecto = '') {
  const valor = process.env[nombre];
  return valor === undefined || valor.trim() === '' ? porDefecto : valor.trim();
}

function entero(nombre, porDefecto) {
  const valor = Number.parseInt(texto(nombre), 10);
  return Number.isInteger(valor) && valor > 0 ? valor : porDefecto;
}

function booleano(nombre, porDefecto = false) {
  const valor = texto(nombre).toLowerCase();
  if (valor === '') return porDefecto;
  return ['true', '1', 'si', 'sí', 'yes'].includes(valor);
}

const env = {
  servicio: 'srv-gestion',
  version: '1.0.0',
  nodeEnv: texto('NODE_ENV', 'development'),
  esProduccion: texto('NODE_ENV') === 'production',
  port: entero('PORT', entero('SERVER_PORT', 3000)),
  corsOrigins: texto('CORS_ORIGINS', '*')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean),
  // Zona horaria para "hoy": validar que la fecha de nacimiento no sea futura y calcular la edad
  zonaHoraria: texto('ZONA_HORARIA', 'America/Bogota'),

  db: Object.freeze({
    url: texto('DATABASE_URL'),
    host: texto('DB_HOST', 'localhost'),
    port: entero('DB_PORT', 5432),
    database: texto('DB_NAME', 'postgres'),
    user: texto('DB_USER', 'postgres'),
    password: process.env.DB_PASSWORD ?? '',
    ssl: booleano('DB_SSL', false),
    poolMax: entero('DB_POOL_MAX', 5)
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
    new Intl.DateTimeFormat('en-CA', { timeZone: env.zonaHoraria });
  } catch {
    throw new Error(`ZONA_HORARIA no es válida: ${env.zonaHoraria}`);
  }
}

env.validarConfiguracion = validarConfiguracion;
module.exports = Object.freeze(env);
