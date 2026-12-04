'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const env = require('../config/env');

const scrypt = promisify(crypto.scrypt);

// Contraseñas: crypto.scrypt con sal aleatoria de 16 bytes por cuenta (recomendado en
// el enunciado). Se guarda "scrypt$N$r$p$sal$hash" para poder verificar aunque cambien
// los parámetros en el futuro.
const SCRYPT = Object.freeze({ N: 16384, r: 8, p: 1, longitud: 64 });

async function derivar(contrasena, sal, { N, r, p, longitud }) {
  return scrypt(contrasena.normalize('NFKC'), sal, longitud, { N, r, p, maxmem: 64 * 1024 * 1024 });
}

async function hashContrasena(contrasena) {
  const sal = crypto.randomBytes(16);
  const hash = await derivar(contrasena, sal, SCRYPT);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, sal.toString('base64'), hash.toString('base64')].join('$');
}

async function verificarContrasena(contrasena, almacenado) {
  const partes = typeof almacenado === 'string' ? almacenado.split('$') : [];
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, N, r, p, salB64, hashB64] = partes;
  const esperado = Buffer.from(hashB64, 'base64');
  const calculado = await derivar(contrasena, Buffer.from(salB64, 'base64'), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    longitud: esperado.length
  });
  return calculado.length === esperado.length && crypto.timingSafeEqual(calculado, esperado);
}

// Hash de referencia para gastar el mismo tiempo cuando el correo no existe y así no
// revelar, por la demora de la respuesta, qué correos están registrados.
let hashDeReferencia = null;
async function simularVerificacion(contrasena) {
  hashDeReferencia ??= await hashContrasena(crypto.randomBytes(16).toString('hex'));
  await verificarContrasena(String(contrasena), hashDeReferencia);
  return false;
}

// Códigos y tokens de un solo uso: aleatorios (crypto) y guardados solo como hash.
function tokenAleatorio(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function codigoNumerico(digitos = 6) {
  return crypto.randomInt(0, 10 ** digitos).toString().padStart(digitos, '0');
}

// HMAC-SHA256 con una clave derivada de JWT_SECRET: aunque alguien lea la tabla, no
// puede probar los 10^6 códigos posibles sin conocer la clave del servidor.
let claveCodigos = null;
function hashToken(valor) {
  claveCodigos ??= crypto.createHmac('sha256', env.jwt.secreto).update('srv-autenticacion:codigos:v1').digest();
  return crypto.createHmac('sha256', claveCodigos).update(String(valor)).digest('hex');
}

function igualesSeguro(a, b) {
  const bufferA = Buffer.from(String(a));
  const bufferB = Buffer.from(String(b));
  return bufferA.length === bufferB.length && crypto.timingSafeEqual(bufferA, bufferB);
}

module.exports = {
  hashContrasena,
  verificarContrasena,
  simularVerificacion,
  tokenAleatorio,
  codigoNumerico,
  hashToken,
  igualesSeguro
};
