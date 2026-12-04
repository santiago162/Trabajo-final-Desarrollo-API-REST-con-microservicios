'use strict';

// Interfaz común de los generadores de reportes que crea la fábrica (reports/fabricaReportes.js)
class GeneradorReporte {
  get tipoContenido() {
    throw new Error(`${this.constructor.name} debe definir tipoContenido`);
  }

  // eslint-disable-next-line no-unused-vars
  nombreArchivo(fecha) {
    throw new Error(`${this.constructor.name} debe definir nombreArchivo()`);
  }

  // Devuelve el archivo completo (Buffer) o rechaza: nunca un archivo a medias
  // eslint-disable-next-line no-unused-vars
  async generar(datos) {
    throw new Error(`${this.constructor.name} debe implementar generar()`);
  }
}

module.exports = GeneradorReporte;
