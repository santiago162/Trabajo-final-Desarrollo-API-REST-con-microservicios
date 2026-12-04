'use strict';

const AppError = require('./AppError');
const env = require('../config/env');

// Error de un campo puntual. Se reúnen todos para responder un solo 400 con la lista
// de campos que fallan: { campo, mensaje }.
class ErrorCampo extends Error {
  constructor(campo, mensaje) {
    super(mensaje);
    this.name = 'ErrorCampo';
    this.campo = campo;
  }
}

const vacio = (valor) => valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');

// Fecha de hoy (AAAA-MM-DD) en la zona horaria configurada (Colombia por defecto)
function hoy() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: env.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const TIPOS_TELEFONO = Object.freeze(['Celular', 'Fijo', 'Trabajo', 'Otro']);

// Cada regla devuelve el valor normalizado o lanza ErrorCampo
const reglas = {
  // Obligatorio cuando corresponda y sin superar el tamaño de la columna
  texto(valor, campo, { max, requerido = true } = {}) {
    if (vacio(valor)) {
      if (requerido) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
      return null;
    }
    if (typeof valor !== 'string') throw new ErrorCampo(campo, `El campo ${campo} debe ser un texto`);
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (max && limpio.length > max) {
      throw new ErrorCampo(campo, `El campo ${campo} no puede superar ${max} caracteres`);
    }
    return limpio;
  },

  // Enteros positivos (acepta "5" o 5)
  enteroPositivo(valor, campo = 'id') {
    if (vacio(valor)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    const numero = typeof valor === 'string' && /^\d+$/.test(valor.trim()) ? Number(valor) : valor;
    if (!Number.isInteger(numero) || numero <= 0 || numero > 2147483647) {
      throw new ErrorCampo(campo, `El campo ${campo} debe ser un entero positivo`);
    }
    return numero;
  },

  // Fecha real con formato AAAA-MM-DD; con noFutura no puede ser posterior a hoy
  fecha(valor, campo, { noFutura = false, minima = '1900-01-01' } = {}) {
    if (vacio(valor)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    const textoFecha = typeof valor === 'string' ? valor.trim() : '';
    const partes = /^(\d{4})-(\d{2})-(\d{2})(?:T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(textoFecha);
    if (!partes) throw new ErrorCampo(campo, `El campo ${campo} debe tener el formato AAAA-MM-DD`);
    const [anio, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
    const comprobacion = new Date(Date.UTC(anio, mes - 1, dia));
    if (comprobacion.getUTCFullYear() !== anio || comprobacion.getUTCMonth() !== mes - 1 || comprobacion.getUTCDate() !== dia) {
      throw new ErrorCampo(campo, `El campo ${campo} no es una fecha real`);
    }
    const fecha = `${partes[1]}-${partes[2]}-${partes[3]}`;
    if (fecha < minima) throw new ErrorCampo(campo, `El campo ${campo} no puede ser anterior a ${minima}`);
    if (noFutura && fecha > hoy()) throw new ErrorCampo(campo, `El campo ${campo} no puede ser una fecha futura`);
    return fecha;
  },

  // Entre 7 y 15 dígitos, admite + inicial
  telefono(valor, campo = 'numeroTelefono') {
    const numero = typeof valor === 'number' ? String(valor) : valor;
    if (vacio(numero)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    if (typeof numero !== 'string' || !/^\+?\d{7,15}$/.test(numero.trim())) {
      throw new ErrorCampo(campo, `El campo ${campo} debe tener entre 7 y 15 dígitos (admite + inicial)`);
    }
    return numero.trim();
  },

  // Dentro de la lista permitida (sin importar mayúsculas: "celular" -> "Celular")
  tipoTelefono(valor, campo = 'tipoTelefono') {
    if (vacio(valor)) throw new ErrorCampo(campo, `El campo ${campo} es obligatorio`);
    const tipo = typeof valor === 'string' ? TIPOS_TELEFONO.find((t) => t.toLowerCase() === valor.trim().toLowerCase()) : undefined;
    if (!tipo) throw new ErrorCampo(campo, `El campo ${campo} debe ser uno de: ${TIPOS_TELEFONO.join(', ')}`);
    return tipo;
  },

  // Direcciones web que empiezan por http:// o https://
  url(valor, campo, { max = 255 } = {}) {
    const direccion = reglas.texto(valor, campo, { max });
    let valida = /^https?:\/\//i.test(direccion) && !/\s/.test(direccion);
    if (valida) {
      try {
        valida = Boolean(new URL(direccion).hostname);
      } catch {
        valida = false;
      }
    }
    if (!valida) throw new ErrorCampo(campo, `El campo ${campo} debe ser una dirección web que empiece por http:// o https://`);
    return direccion;
  },

  // true/false o 1/0
  booleano(valor, campo) {
    if (valor === true || valor === 1 || valor === '1' || valor === 'true') return true;
    if (valor === false || valor === 0 || valor === '0' || valor === 'false') return false;
    throw new ErrorCampo(campo, `El campo ${campo} debe ser true o false`);
  }
};

function exigirObjeto(datos) {
  if (datos === null || typeof datos !== 'object' || Array.isArray(datos)) {
    throw AppError.solicitudInvalida('El cuerpo de la petición debe ser un objeto JSON');
  }
}

// Asigna los campos del cliente a un modelo por medio de sus setters (que validan) y
// reúne todos los errores. Con parcial=true solo se asignan los campos enviados (PUT).
// Los campos que no están en la lista (edad, estado...) se ignoran.
function asignarCampos(modelo, datos, campos, { parcial = false } = {}) {
  exigirObjeto(datos);
  const enviados = campos.filter((campo) => datos[campo] !== undefined);
  if (parcial && enviados.length === 0) {
    throw AppError.solicitudInvalida(`Envíe al menos uno de los campos: ${campos.join(', ')}`);
  }
  const detalles = [];
  for (const campo of parcial ? enviados : campos) {
    try {
      modelo[campo] = datos[campo];
    } catch (error) {
      if (!(error instanceof ErrorCampo)) throw error;
      detalles.push({ campo: error.campo, mensaje: error.message });
    }
  }
  if (detalles.length) throw AppError.validacion(detalles);
  return modelo;
}

// Valida un identificador recibido en la ruta (/api/usuarios/:id)
function idValido(valor, campo = 'id') {
  try {
    return reglas.enteroPositivo(valor, campo);
  } catch (error) {
    throw AppError.validacion([{ campo: error.campo, mensaje: error.message }]);
  }
}

module.exports = { reglas, asignarCampos, idValido, ErrorCampo, hoy, TIPOS_TELEFONO };
