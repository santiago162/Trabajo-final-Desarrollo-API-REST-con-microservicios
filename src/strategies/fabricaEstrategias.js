'use strict';

const AppError = require('../utils/AppError');

// Patrón Factory Method: quien necesita una estrategia de ingreso pide QUÉ método quiere
// ("correo", "google", "facebook") y la fábrica sabe CÓMO construirla con sus
// dependencias y su configuración. Se registra un creador por método.
function crearFabricaEstrategias(creadores) {
  const registro = new Map(Object.entries(creadores));

  return Object.freeze({
    crear(metodo) {
      const creador = registro.get(metodo);
      if (!creador) {
        throw AppError.noEncontrado(`Método de ingreso no soportado: ${metodo}. Use: ${[...registro.keys()].join(', ')}`);
      }
      return creador();
    },

    metodos() {
      return [...registro.keys()];
    }
  });
}

module.exports = crearFabricaEstrategias;
