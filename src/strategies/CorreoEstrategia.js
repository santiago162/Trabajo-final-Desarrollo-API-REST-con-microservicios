'use strict';

const EstrategiaIngreso = require('./EstrategiaIngreso');
const AppError = require('../utils/AppError');
const { validar, reglas } = require('../utils/validadores');
const { simularVerificacion } = require('../utils/seguridad');

// Estrategia de ingreso con correo y contraseña
class CorreoEstrategia extends EstrategiaIngreso {
  #cuentas;

  constructor({ cuentaRepository }) {
    super();
    this.#cuentas = cuentaRepository;
  }

  get metodo() {
    return 'correo';
  }

  async autenticar(credenciales) {
    const { correo, password } = validar(credenciales, {
      correo: (v) => reglas.correo(v),
      password: (v) => reglas.requerido(v, 'password')
    });

    // Mismo mensaje si el correo no existe o la clave es errada (no revela qué falló)
    const incorrectas = AppError.noAutorizado('Correo o contraseña incorrectos');

    const cuenta = await this.#cuentas.buscarPorCorreo(correo);
    if (!cuenta || !cuenta.tieneContrasena()) {
      await simularVerificacion(password); // misma demora que una verificación real
      throw incorrectas;
    }
    if (!(await cuenta.coincideContrasena(password))) {
      throw incorrectas;
    }
    // Solo una cuenta verificada puede iniciar sesión
    if (!cuenta.verificada) {
      throw AppError.prohibido(
        'La cuenta aún no está verificada. Revise su correo o solicite un nuevo código en /api/auth/reenviar-verificacion'
      );
    }
    return cuenta;
  }
}

module.exports = CorreoEstrategia;
