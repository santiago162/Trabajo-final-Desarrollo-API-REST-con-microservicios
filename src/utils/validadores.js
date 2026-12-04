'use strict';

const AppError = require('./AppError');

// Error de un campo puntual. validar() los reúne todos para responder un solo 400
// con la lista de campos que fallan.
class ErrorCampo extends Error {
  constructor(campo, mensaje) {
    super(mensaje);
    this.name = 'ErrorCampo';
    this.campo = campo;
  }
}

const vacio = (valor) => valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');

// Cada regla devuelve el valor ya normalizado o lanza ErrorCampo
const reglas = {
  texto(valor, campo, { max, requerido = true } = {}) {
    if (vacio(valor)) {
      if (requerido) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
      return null;
    }
    if (typeof valor !== 'string') {
      throw new ErrorCampo(campo, `El campo ${campo} debe ser un texto`);
    }
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (max && limpio.length > max) {
      throw new ErrorCampo(campo, `El campo ${campo} no puede superar ${max} caracteres`);
    }
    return limpio;
  },

  // Formato válido; se guarda sin espacios y en minúsculas
  correo(valor, campo = 'correo') {
    const correo = reglas.texto(valor, campo, { max: 254 }).replace(/\s/g, '').toLowerCase();
    const [local = ''] = correo.split('@');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(correo) || local.length > 64 || correo.includes('..')) {
      throw new ErrorCampo(campo, `El campo ${campo} no tiene un formato de correo válido`);
    }
    return correo;
  },

  // Mínimo 8 caracteres, con mayúscula, minúscula y número
  contrasena(valor, campo = 'password') {
    if (vacio(valor)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    if (typeof valor !== 'string') throw new ErrorCampo(campo, `El campo ${campo} debe ser un texto`);
    const faltas = [];
    if (valor.length < 8) faltas.push('mínimo 8 caracteres');
    if (!/[A-ZÁÉÍÓÚÑ]/.test(valor)) faltas.push('una letra mayúscula');
    if (!/[a-záéíóúñ]/.test(valor)) faltas.push('una letra minúscula');
    if (!/\d/.test(valor)) faltas.push('un número');
    if (faltas.length) {
      throw new ErrorCampo(campo, `La contraseña debe tener ${faltas.join(', ')}`);
    }
    if (valor.length > 128) throw new ErrorCampo(campo, 'La contraseña no puede superar 128 caracteres');
    return valor;
  },

  // Solo comprueba que venga: en el login no se revela qué reglas cumple la clave
  requerido(valor, campo) {
    if (vacio(valor)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    if (typeof valor !== 'string') throw new ErrorCampo(campo, `El campo ${campo} debe ser un texto`);
    if (valor.length > 256) throw new ErrorCampo(campo, `El campo ${campo} es demasiado largo`);
    return valor;
  },

  codigoVerificacion(valor, campo = 'codigo') {
    const codigo = typeof valor === 'number' ? String(valor).padStart(6, '0') : valor;
    if (vacio(codigo)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    if (typeof codigo !== 'string' || !/^\d{6}$/.test(codigo.trim())) {
      throw new ErrorCampo(campo, `El campo ${campo} debe tener 6 dígitos`);
    }
    return codigo.trim();
  },

  // Tokens y códigos aleatorios en base64url
  tokenOpaco(valor, campo) {
    if (vacio(valor)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    if (typeof valor !== 'string' || !/^[A-Za-z0-9_-]{20,200}$/.test(valor.trim())) {
      throw new ErrorCampo(campo, `El campo ${campo} no es válido`);
    }
    return valor.trim();
  },

  enteroPositivo(valor, campo = 'id') {
    const numero = typeof valor === 'string' && /^\d+$/.test(valor.trim()) ? Number(valor) : valor;
    if (!Number.isInteger(numero) || numero <= 0 || numero > 2147483647) {
      throw new ErrorCampo(campo, `El campo ${campo} debe ser un entero positivo`);
    }
    return numero;
  }
};

// Valida un objeto completo contra un esquema { campo: (valor) => valorNormalizado }.
// Responde 400 con todos los campos que fallan. Los campos que no estén en el
// esquema se ignoran: el cliente no puede imponer valores de control.
function validar(datos, esquema) {
  if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
    throw AppError.solicitudInvalida('El cuerpo de la petición debe ser un objeto JSON');
  }
  const valores = {};
  const detalles = [];
  for (const [campo, regla] of Object.entries(esquema)) {
    try {
      valores[campo] = regla(datos[campo]);
    } catch (error) {
      if (!(error instanceof ErrorCampo)) throw error;
      detalles.push({ campo: error.campo, mensaje: error.message });
    }
  }
  if (detalles.length) throw AppError.validacion(detalles);
  return valores;
}

module.exports = { reglas, validar, ErrorCampo };
