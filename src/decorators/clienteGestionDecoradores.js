'use strict';

const { setTimeout: esperar } = require('node:timers/promises');

// Patrón Decorator: añade comportamiento a las llamadas entre servicios sin modificar el
// cliente HTTP. Cada decorador tiene la misma interfaz (obtenerPersonas) y envuelve a
// otro objeto con esa interfaz, así que se pueden apilar en cualquier orden:
//   new ConMedicionDeTiempo(new ConReintentos(new GestionHttpCliente(...)))
class ClienteGestionDecorador {
  #cliente;

  constructor(cliente) {
    if (typeof cliente?.obtenerPersonas !== 'function') {
      throw new TypeError('El objeto decorado debe tener el método obtenerPersonas(token)');
    }
    this.#cliente = cliente;
  }

  obtenerPersonas(token) {
    return this.#cliente.obtenerPersonas(token);
  }
}

// Reintenta ante caídas de red o errores 5xx (p. ej., Render reiniciando el servicio),
// con espera creciente entre intentos: 1,5 s, 3 s...
class ConReintentos extends ClienteGestionDecorador {
  #reintentos;
  #esperaMs;
  #logger;

  constructor(cliente, { reintentos, esperaMs, logger }) {
    super(cliente);
    this.#reintentos = reintentos;
    this.#esperaMs = esperaMs;
    this.#logger = logger;
  }

  async obtenerPersonas(token) {
    for (let intento = 0; ; intento += 1) {
      try {
        return await super.obtenerPersonas(token);
      } catch (error) {
        if (!error.reintentable || intento >= this.#reintentos) throw error;
        const espera = this.#esperaMs * 2 ** intento;
        this.#logger.warn(`Reintento ${intento + 1}/${this.#reintentos} de la llamada a srv-gestion en ${espera} ms`, {
          motivo: error.message
        });
        await esperar(espera);
      }
    }
  }
}

// Registra cuánto tardó la llamada (incluidos los reintentos) y si tuvo éxito
class ConMedicionDeTiempo extends ClienteGestionDecorador {
  #logger;

  constructor(cliente, { logger }) {
    super(cliente);
    this.#logger = logger;
  }

  async obtenerPersonas(token) {
    const inicio = performance.now();
    try {
      const personas = await super.obtenerPersonas(token);
      this.#logger.info(`srv-gestion entregó ${personas.length} personas en ${Math.round(performance.now() - inicio)} ms`);
      return personas;
    } catch (error) {
      this.#logger.warn(`La llamada a srv-gestion falló tras ${Math.round(performance.now() - inicio)} ms`, {
        motivo: error.message
      });
      throw error;
    }
  }
}

module.exports = { ClienteGestionDecorador, ConReintentos, ConMedicionDeTiempo };
