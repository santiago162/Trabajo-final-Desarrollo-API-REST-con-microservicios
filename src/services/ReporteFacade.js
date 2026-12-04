'use strict';

const AppError = require('../utils/AppError');
const PersonaReporte = require('../models/PersonaReporte');

const comparador = new Intl.Collator('es', { sensitivity: 'base' });

// Patrón Facade: una sola operación, generarReportePersonas(), esconde los pasos del
// reporte. El controlador no sabe que hay un cliente HTTP con reintentos, un adaptador
// de datos ni un generador de PDF:
//   1. consulta los datos a srv-gestion (reenviando el token)
//   2. los organiza (PersonaReporte, orden alfabético)
//   3. dibuja el PDF con el generador que entrega la fábrica
class ReporteFacade {
  #clienteGestion;
  #fabricaReportes;
  #logger;

  constructor({ clienteGestion, fabricaReportes, logger }) {
    this.#clienteGestion = clienteGestion;
    this.#fabricaReportes = fabricaReportes;
    this.#logger = logger;
  }

  async generarReportePersonas({ token, correo }) {
    // 1. Consultar (errores 401/502/503 suben tal cual al manejador central)
    const datos = await this.#clienteGestion.obtenerPersonas(token);

    // 2. Organizar
    const personas = datos
      .map((persona) => PersonaReporte.desdeGestion(persona))
      .sort((a, b) => comparador.compare(a.nombreCompleto, b.nombreCompleto));

    // 3. Dibujar el archivo completo en memoria (no se guarda en disco)
    const generador = this.#fabricaReportes.crear('personas');
    const fecha = new Date();
    let contenido;
    try {
      contenido = await generador.generar({ personas, solicitante: correo, fecha });
    } catch (error) {
      this.#logger.error('No se pudo generar el PDF', { error });
      throw new AppError(500, 'No se pudo generar el reporte en PDF');
    }

    return { contenido, tipoContenido: generador.tipoContenido, nombreArchivo: generador.nombreArchivo(fecha), total: personas.length };
  }
}

module.exports = ReporteFacade;
