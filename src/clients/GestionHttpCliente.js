'use strict';

const AppError = require('../utils/AppError');

// Error de una llamada a srv-gestion. "reintentable" indica si vale la pena repetirla
// (caída de red o error 5xx) o no (token rechazado, respuesta con formato inválido).
function errorServicio(estado, mensaje, { reintentable, causa } = {}) {
  const error = new AppError(estado, mensaje);
  error.reintentable = Boolean(reintentable);
  error.causa = causa;
  return error;
}

// Cliente HTTPS de srv-gestion. Reportes no se conecta a ninguna base de datos: pide los
// datos a gestión reenviando el token de la persona que solicitó el reporte.
// GET /api/usuarios ya entrega cada persona activa con sus teléfonos y perfiles.
class GestionHttpCliente {
  #urlBase;
  #tiempoEsperaMs;

  constructor({ url, tiempoEsperaMs }) {
    this.#urlBase = url;
    this.#tiempoEsperaMs = tiempoEsperaMs;
  }

  async obtenerPersonas(token) {
    let respuesta;
    try {
      respuesta = await fetch(`${this.#urlBase}/api/usuarios`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(this.#tiempoEsperaMs)
      });
    } catch (error) {
      const agotoEspera = error.name === 'TimeoutError' || error.name === 'AbortError';
      throw errorServicio(
        503,
        agotoEspera
          ? 'El servicio de gestión de personal no respondió a tiempo. Intente de nuevo en un minuto.'
          : 'No se pudo conectar con el servicio de gestión de personal',
        // Si ya se esperó el tiempo completo no se repite (Render ya tuvo tiempo de despertar)
        { reintentable: !agotoEspera, causa: error }
      );
    }

    if (respuesta.status === 401) {
      throw AppError.noAutorizado('El servicio de gestión de personal rechazó el token');
    }
    if (!respuesta.ok) {
      throw errorServicio(502, `El servicio de gestión de personal respondió con un error (${respuesta.status})`, {
        reintentable: respuesta.status >= 500
      });
    }

    let datos;
    try {
      datos = await respuesta.json();
    } catch (error) {
      throw errorServicio(502, 'El servicio de gestión de personal entregó una respuesta inválida', { causa: error });
    }
    if (!Array.isArray(datos)) {
      throw errorServicio(502, 'El servicio de gestión de personal entregó datos con un formato inesperado');
    }
    return datos;
  }
}

module.exports = GestionHttpCliente;
