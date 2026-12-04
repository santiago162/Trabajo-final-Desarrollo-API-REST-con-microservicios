'use strict';

const AppError = require('../utils/AppError');
const { validar, reglas } = require('../utils/validadores');
const { hashContrasena } = require('../utils/seguridad');
const { EVENTOS, SUSCRIPTORES } = require('../events/eventos');

// Registro, inicio de sesión con correo y perfil de la cuenta
class AuthService {
  #cuentas;
  #eventBus;
  #fabricaEstrategias;
  #tokens;

  constructor({ cuentaRepository, eventBus, fabricaEstrategias, tokenService }) {
    this.#cuentas = cuentaRepository;
    this.#eventBus = eventBus;
    this.#fabricaEstrategias = fabricaEstrategias;
    this.#tokens = tokenService;
  }

  async registrar(datos) {
    const { correo, password, nombre } = validar(datos, {
      correo: (v) => reglas.correo(v),
      password: (v) => reglas.contrasena(v),
      nombre: (v) => reglas.texto(v, 'nombre', { max: 100 })
    });

    const conflicto = AppError.conflicto('Ya existe una cuenta registrada con ese correo', [
      { campo: 'correo', mensaje: 'El correo ya está registrado' }
    ]);
    if (await this.#cuentas.buscarPorCorreo(correo)) throw conflicto;

    const passwordHash = await hashContrasena(password);
    let cuenta;
    try {
      // La cuenta queda pendiente de verificación (verificada = FALSE)
      cuenta = await this.#cuentas.crear({ correo, nombre, passwordHash });
    } catch (error) {
      if (error.code === '23505') throw conflicto; // dos registros simultáneos
      throw error;
    }

    // Observer: el suscriptor de correo genera y envía la verificación
    const resultados = await this.#eventBus.emitir(EVENTOS.CUENTA_REGISTRADA, { cuenta });
    const correoEnviado = resultados.find((r) => r.suscriptor === SUSCRIPTORES.CORREO_VERIFICACION)?.ok === true;

    return {
      mensaje: correoEnviado
        ? 'Cuenta creada. Enviamos un código y un enlace de verificación a su correo.'
        : 'Cuenta creada, pero no se pudo enviar el correo de verificación. Solicite el reenvío en POST /api/auth/reenviar-verificacion.',
      correoEnviado,
      cuenta: cuenta.toJSON()
    };
  }

  // Strategy + Factory Method: la fábrica entrega la estrategia "correo"
  async iniciarSesion(credenciales) {
    const cuenta = await this.#fabricaEstrategias.crear('correo').autenticar(credenciales);
    await this.#eventBus.emitir(EVENTOS.SESION_INICIADA, { cuentaId: cuenta.id, metodo: 'correo' });
    return { ...this.#tokens.emitir(cuenta, 'correo'), cuenta: cuenta.toJSON() };
  }

  async perfil(cuentaId) {
    const cuenta = await this.#cuentas.buscarPorId(cuentaId);
    if (!cuenta) throw AppError.noEncontrado('La cuenta ya no existe');
    return cuenta.toJSON();
  }
}

module.exports = AuthService;
