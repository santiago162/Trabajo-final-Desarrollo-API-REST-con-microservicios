'use strict';

// Envuelve un método de servicio en un controlador de Express con try/catch: responde
// con el estado indicado y pasa cualquier error al manejador central. Así cada
// controlador solo dice qué servicio llama y con qué datos de la petición.
function manejar(estado, accion) {
  return async function controlador(req, res, next) {
    try {
      const resultado = await accion(req);
      res.status(estado).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}

module.exports = manejar;
