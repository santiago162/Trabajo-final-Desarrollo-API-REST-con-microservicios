'use strict';

const AppError = require('../utils/AppError');
const OAuthError = require('../utils/OAuthError');
const logger = require('../utils/logger');
const { validar, reglas } = require('../utils/validadores');
const { tokenAleatorio, hashToken } = require('../utils/seguridad');
const { EVENTOS } = require('../events/eventos');

// Flujo OAuth 2.0 (Authorization Code) para Google y Facebook:
//   1. iniciar(): genera un state aleatorio, lo guarda (hash) y arma la URL del proveedor
//   2. completar(): en el callback comprueba el state, autentica con la estrategia y
//      redirige a APP_REDIRECT_URL con un código de un solo uso (5 min)
//   3. canjearCodigo(): el cliente cambia ese código por el JWT. El JWT nunca va en la URL.
class OAuthService {
  #fabrica;
  #oauth;
  #cuentas;
  #tokens;
  #eventBus;
  #config;

  constructor({ fabricaEstrategias, oauthRepository, cuentaRepository, tokenService, eventBus, config }) {
    this.#fabrica = fabricaEstrategias;
    this.#oauth = oauthRepository;
    this.#cuentas = cuentaRepository;
    this.#tokens = tokenService;
    this.#eventBus = eventBus;
    this.#config = config;
  }

  #estrategia(proveedor) {
    const estrategia = this.#fabrica.crear(proveedor);
    if (!estrategia.configurada) {
      throw AppError.noDisponible(`El ingreso con ${estrategia.nombreVisible} no está configurado en el servidor`);
    }
    return estrategia;
  }

  async iniciar(proveedor) {
    const estrategia = this.#estrategia(proveedor);
    const state = tokenAleatorio(32);
    await this.#oauth.guardarEstado({ hash: hashToken(state), proveedor, minutosVigencia: this.#config.minutosEstado });

    // Limpieza ocasional de registros vencidos; si falla no afecta el ingreso
    if (Math.random() < 0.1) {
      this.#oauth.eliminarVencidos().catch((error) => logger.warn('No se pudieron limpiar registros vencidos', { error }));
    }
    return estrategia.urlAutorizacion(state);
  }

  // Siempre devuelve la URL de redirección: con ?codigo=... si todo salió bien o con
  // ?error=...&mensaje=... si la persona canceló, falta el correo, el state no es válido...
  async completar(proveedor, consulta = {}) {
    try {
      const estrategia = this.#estrategia(proveedor);
      const { state, code, error, error_reason: motivo } = consulta;

      if (error) {
        const cancelado = error === 'access_denied' || motivo === 'user_denied';
        throw new OAuthError(
          cancelado ? 'cancelado' : 'proveedor_error',
          cancelado
            ? `Se canceló el inicio de sesión con ${estrategia.nombreVisible}`
            : `${estrategia.nombreVisible} no completó el inicio de sesión`
        );
      }
      if (typeof state !== 'string' || typeof code !== 'string' || !state || !code) {
        throw new OAuthError('solicitud_invalida', `La respuesta de ${estrategia.nombreVisible} está incompleta`);
      }

      // El state debe existir, ser de este proveedor, no haberse usado y no haber vencido
      const stateValido = await this.#oauth.consumirEstado({ hash: hashToken(state), proveedor });
      if (!stateValido) {
        throw new OAuthError('state_invalido', 'La solicitud de inicio de sesión no es válida o venció. Inténtelo de nuevo.');
      }

      const cuenta = await estrategia.autenticar({ codigo: code });

      const codigo = tokenAleatorio(32);
      await this.#oauth.guardarCodigoIntercambio({
        hash: hashToken(codigo),
        cuentaId: cuenta.id,
        proveedor,
        minutosVigencia: this.#config.minutosCodigoIntercambio
      });
      return this.#redireccion({ codigo });
    } catch (error) {
      if (error instanceof OAuthError) {
        logger.warn('Inicio de sesión OAuth no completado', { proveedor, codigo: error.codigo, motivo: error.message });
        return this.#redireccion({ error: error.codigo, mensaje: error.message });
      }
      if (error instanceof AppError) {
        logger.warn('Inicio de sesión OAuth no completado', { proveedor, motivo: error.message });
        return this.#redireccion({ error: 'no_disponible', mensaje: error.message });
      }
      logger.error('Error inesperado en el callback de OAuth', { proveedor, error });
      return this.#redireccion({ error: 'error_interno', mensaje: 'No se pudo completar el inicio de sesión. Inténtelo de nuevo.' });
    }
  }

  #redireccion(parametros) {
    const url = new URL(this.#config.appRedirectUrl);
    for (const [clave, valor] of Object.entries(parametros)) {
      url.searchParams.set(clave, valor);
    }
    return url.toString();
  }

  async canjearCodigo(datos) {
    const { codigo } = validar(datos, { codigo: (v) => reglas.requerido(v, 'codigo') });

    const canje = await this.#oauth.consumirCodigoIntercambio(hashToken(codigo.trim()));
    if (!canje) throw AppError.noAutorizado('El código no es válido, ya se usó o venció');

    const cuenta = await this.#cuentas.buscarPorId(canje.cuentaId);
    if (!cuenta) throw AppError.noAutorizado('La cuenta asociada al código ya no existe');

    await this.#eventBus.emitir(EVENTOS.SESION_INICIADA, { cuentaId: cuenta.id, metodo: canje.proveedor });
    return { ...this.#tokens.emitir(cuenta, canje.proveedor), cuenta: cuenta.toJSON() };
  }
}

module.exports = OAuthService;
