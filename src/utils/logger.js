'use strict';

// Patrón Singleton: todo el servicio comparte un único registro de eventos (logger),
// con el mismo formato y el mismo nombre de servicio en cada línea.
// El detalle técnico de los errores (traza, SQL, códigos) se escribe aquí, en el
// servidor, y nunca viaja en la respuesta al cliente.
class Logger {
  static #instancia = null;
  static #creando = false;

  #servicio;
  #formatoJson;

  constructor(servicio, formatoJson) {
    if (!Logger.#creando) {
      throw new Error('Logger es un Singleton: use Logger.obtener()');
    }
    this.#servicio = servicio;
    this.#formatoJson = formatoJson;
  }

  static obtener() {
    if (!Logger.#instancia) {
      Logger.#creando = true;
      try {
        Logger.#instancia = new Logger(process.env.SERVICE_NAME || 'srv-autenticacion', process.env.NODE_ENV === 'production');
      } finally {
        Logger.#creando = false;
      }
    }
    return Logger.#instancia;
  }

  info(mensaje, datos) {
    this.#escribir('info', mensaje, datos);
  }

  warn(mensaje, datos) {
    this.#escribir('warn', mensaje, datos);
  }

  error(mensaje, datos) {
    this.#escribir('error', mensaje, datos);
  }

  // Convierte los Error en objetos planos para que se puedan registrar completos
  static #serializar(valor) {
    if (valor instanceof Error) {
      return {
        nombre: valor.name,
        mensaje: valor.message,
        ...(valor.code && { codigo: valor.code }),
        ...(valor.detail && { detalle: valor.detail }),
        traza: valor.stack
      };
    }
    if (valor && typeof valor === 'object') {
      return Object.fromEntries(Object.entries(valor).map(([clave, v]) => [clave, Logger.#serializar(v)]));
    }
    return valor;
  }

  #escribir(nivel, mensaje, datos) {
    const fecha = new Date().toISOString();
    const salida = nivel === 'error' ? console.error : console.log;
    const extra = datos === undefined ? undefined : Logger.#serializar(datos);

    if (this.#formatoJson) {
      salida(JSON.stringify({ fecha, nivel, servicio: this.#servicio, mensaje, ...(extra && { datos: extra }) }));
      return;
    }
    const linea = `[${fecha}] ${nivel.toUpperCase().padEnd(5)} ${mensaje}`;
    salida(extra === undefined ? linea : `${linea} ${JSON.stringify(extra, null, 2)}`);
  }
}

module.exports = Logger.obtener();
