'use strict';

// Patrón Strategy: cada método de ingreso (correo, Google, Facebook) es una estrategia
// intercambiable con la misma operación autenticar(credenciales) -> Cuenta.
// Quien la usa (AuthService, OAuthService) no sabe cómo se comprueba la identidad;
// añadir otro método es crear otra estrategia y registrarla en la fábrica.
class EstrategiaIngreso {
  get metodo() {
    throw new Error('Cada estrategia debe definir su método');
  }

  // Debe devolver la Cuenta autenticada o lanzar un AppError
  // eslint-disable-next-line no-unused-vars
  async autenticar(credenciales) {
    throw new Error(`La estrategia ${this.constructor.name} no implementa autenticar()`);
  }
}

module.exports = EstrategiaIngreso;
