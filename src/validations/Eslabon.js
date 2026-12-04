'use strict';

// Patrón Chain of Responsibility: cadena propia de validaciones de negocio que se ejecuta
// antes de escribir en la base de datos. Cada eslabón comprueba una sola regla (la
// persona existe, la red existe, el perfil no está repetido...) y, si se cumple, pasa el
// contexto al siguiente; si no, corta la cadena lanzando el AppError que corresponde.
// Cada operación arma la cadena que necesita con los eslabones que le sirven.
class Eslabon {
  #siguiente = null;

  enlazar(siguiente) {
    this.#siguiente = siguiente;
    return siguiente;
  }

  async manejar(contexto) {
    await this.verificar(contexto);
    return this.#siguiente ? this.#siguiente.manejar(contexto) : contexto;
  }

  // eslint-disable-next-line no-unused-vars
  async verificar(contexto) {
    throw new Error(`El eslabón ${this.constructor.name} no implementa verificar()`);
  }
}

// Une los eslabones en el orden recibido y devuelve el primero
function crearCadena(...eslabones) {
  eslabones.reduce((anterior, actual) => anterior.enlazar(actual));
  return eslabones[0];
}

module.exports = { Eslabon, crearCadena };
