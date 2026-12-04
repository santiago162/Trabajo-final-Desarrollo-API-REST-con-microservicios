'use strict';

const AppError = require('../utils/AppError');
const ReportePersonasPdf = require('./ReportePersonasPdf');

// Patrón Factory Method: quien necesita un reporte pide su tipo ("personas") y la
// fábrica sabe con qué clase y configuración se construye. Para un reporte nuevo
// (p. ej. en Excel) basta con registrar otro creador aquí.
function crearFabricaReportes({ zonaHoraria }) {
  const creadores = {
    personas: () => new ReportePersonasPdf({ zonaHoraria })
  };

  return Object.freeze({
    crear(tipo) {
      if (!Object.hasOwn(creadores, tipo)) {
        throw AppError.noEncontrado(`Tipo de reporte no soportado: ${tipo}. Use: ${Object.keys(creadores).join(', ')}`);
      }
      return creadores[tipo]();
    }
  });
}

module.exports = crearFabricaReportes;
