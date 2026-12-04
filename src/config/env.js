'use strict';

// Configuración del microservicio. Todo valor sensible o que cambia entre entornos
// sale de variables de entorno: en local desde el archivo .env (process.loadEnvFile,
// disponible desde Node 20.12) y en Render/Vercel desde el panel de la plataforma.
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

// jsonwebtoken interpreta un texto numérico como milisegundos ("3600" = 3,6 s),
// así que un valor solo con dígitos se convierte a número (segundos).
function duracionJwt(valor) {
  return /^\d+$/.test(valor) ? Number(valor) : valor;
}

const sinBarraFinal = (url) => url.replace(/\/+$/, '');

const port = entero('PORT', entero('SERVER_PORT', 3001));

// Dirección pública del servicio: se usa para armar el enlace de verificación y las
// direcciones de retorno de OAuth. Render y Vercel exponen la suya automáticamente.
const urlPublica = sinBarraFinal(
  texto('PUBLIC_URL') ||
    texto('RENDER_EXTERNAL_URL') ||
    (texto('VERCEL_PROJECT_PRODUCTION_URL') ? `https://${texto('VERCEL_PROJECT_PRODUCTION_URL')}` : '') ||
    `http://localhost:${port}`
);

const env = {
  servicio: 'srv-autenticacion',
  version: '1.0.0',
  nodeEnv: texto('NODE_ENV', 'development'),
  esProduccion: texto('NODE_ENV') === 'production',
  port,
  urlPublica,
  corsOrigins: texto('CORS_ORIGINS', '*')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean),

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

  jwt: Object.freeze({
    secreto: texto('JWT_SECRET'),
    expiraEn: duracionJwt(texto('JWT_EXPIRES_IN', '1h')),
    emisor: 'srv-autenticacion'
  }),

  verificacion: Object.freeze({
    minutosCodigo: 15,
    horasEnlace: 24,
    maxIntentos: 5,
    segundosEntreReenvios: 60
  }),

  oauth: Object.freeze({
    minutosEstado: 10,
    minutosCodigoIntercambio: 5,
    appRedirectUrl: texto('APP_REDIRECT_URL', `${urlPublica}/api/auth/oauth/resultado`),
    tiempoEsperaMs: entero('OAUTH_TIMEOUT_MS', 10000)
  }),

  email: Object.freeze({
    // "emailjs" en despliegue. "consola" solo sirve en desarrollo: imprime el código
    // en el log en lugar de enviarlo y queda bloqueado cuando NODE_ENV=production.
    proveedor: texto('EMAIL_PROVEEDOR', 'emailjs').toLowerCase(),
    nombreApp: texto('APP_NOMBRE', 'Gestión de Personal'),
    emailjs: Object.freeze({
      serviceId: texto('EMAILJS_SERVICE_ID'),
      templateId: texto('EMAILJS_TEMPLATE_ID'),
      publicKey: texto('EMAILJS_PUBLIC_KEY'),
      privateKey: texto('EMAILJS_PRIVATE_KEY')
    })
  }),

  google: Object.freeze({
    clientId: texto('GOOGLE_CLIENT_ID'),
    clientSecret: texto('GOOGLE_CLIENT_SECRET'),
    callbackUrl: `${urlPublica}/api/auth/google/callback`
  }),

  facebook: Object.freeze({
    appId: texto('FACEBOOK_APP_ID'),
    appSecret: texto('FACEBOOK_APP_SECRET'),
    version: texto('FACEBOOK_GRAPH_VERSION', 'v23.0'),
    callbackUrl: `${urlPublica}/api/auth/facebook/callback`
  })
};

// Se ejecuta al arrancar: sin JWT_SECRET el servicio no puede emitir tokens seguros,
// así que no inicia. Lo opcional (correo, Google, Facebook) solo genera advertencias.
function validarConfiguracion(logger) {
  if (!env.jwt.secreto) {
    throw new Error('Falta la variable de entorno obligatoria JWT_SECRET');
  }
  if (env.jwt.secreto.length < 32) {
    logger.warn('JWT_SECRET es corto: use al menos 32 caracteres aleatorios');
  }
  if (env.email.proveedor === 'emailjs') {
    const { serviceId, templateId, publicKey, privateKey } = env.email.emailjs;
    if (!serviceId || !templateId || !publicKey || !privateKey) {
      logger.warn('EmailJS no está configurado: el registro funcionará, pero no se enviarán correos');
    }
  }
  if (!env.google.clientId || !env.google.clientSecret) {
    logger.warn('Google OAuth no está configurado (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)');
  }
  if (!env.facebook.appId || !env.facebook.appSecret) {
    logger.warn('Facebook OAuth no está configurado (FACEBOOK_APP_ID / FACEBOOK_APP_SECRET)');
  }
}

env.validarConfiguracion = validarConfiguracion;
module.exports = Object.freeze(env);
