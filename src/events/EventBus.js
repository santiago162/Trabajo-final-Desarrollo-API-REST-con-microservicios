'use strict';

// Patrón Observer: los servicios publican eventos ("cuenta registrada", "verificación
// solicitada"...) sin saber quién los atiende. Los suscriptores (enviar el correo de
// verificación, auditoría) se registran aparte, en events/suscriptores.js.
//
// emitir() espera a todos los suscriptores y devuelve el resultado de cada uno: así el
// registro puede informar que el correo falló sin detenerse ni perder la cuenta creada.
class EventBus {
  #suscriptores = new Map();
  #logger;

  constructor(logger) {
    this.#logger = logger;
  }

  suscribir(evento, nombre, manejador) {
    if (typeof manejador !== 'function') {
      throw new TypeError(`El suscriptor "${nombre}" debe ser una función`);
    }
    const lista = this.#suscriptores.get(evento) ?? [];
    if (lista.some((s) => s.nombre === nombre)) {
      throw new Error(`El suscriptor "${nombre}" ya está registrado en "${evento}"`);
    }
    lista.push({ nombre, manejador });
    this.#suscriptores.set(evento, lista);
    return () => this.desuscribir(evento, nombre);
  }

  desuscribir(evento, nombre) {
    const lista = this.#suscriptores.get(evento) ?? [];
    this.#suscriptores.set(
      evento,
      lista.filter((s) => s.nombre !== nombre)
    );
  }

  // Notifica a todos los suscriptores. El fallo de uno no impide que corran los demás.
  async emitir(evento, datos) {
    const lista = this.#suscriptores.get(evento) ?? [];
    const resultados = await Promise.allSettled(lista.map((s) => Promise.resolve().then(() => s.manejador(datos))));

    return resultados.map((resultado, i) => {
      const ok = resultado.status === 'fulfilled';
      if (!ok) {
        this.#logger.error(`El suscriptor "${lista[i].nombre}" falló al atender "${evento}"`, { error: resultado.reason });
      }
      return { suscriptor: lista[i].nombre, ok, error: ok ? null : resultado.reason };
    });
  }
}

module.exports = EventBus;
