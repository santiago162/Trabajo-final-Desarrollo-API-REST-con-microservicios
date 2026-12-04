'use strict';

const AppError = require('../utils/AppError');
const { validar, reglas } = require('../utils/validadores');
const { codigoNumerico, tokenAleatorio, hashToken, igualesSeguro } = require('../utils/seguridad');
const { EVENTOS, SUSCRIPTORES } = require('../events/eventos');

// Verificación del correo: códigos de 6 dígitos (15 min, máx. 5 intentos) y enlaces
// (24 h). Ambos son aleatorios, de un solo uso y se guardan solo como hash.
class VerificacionService {
  #cuentas;
  #verificaciones;
  #emisor;
  #db;
  #eventBus;
  #config;
  #urlPublica;

  constructor({ cuentaRepository, verificacionRepository, emisorCorreo, db, eventBus, config, urlPublica }) {
    this.#cuentas = cuentaRepository;
    this.#verificaciones = verificacionRepository;
    this.#emisor = emisorCorreo;
    this.#db = db;
    this.#eventBus = eventBus;
    this.#config = config;
    this.#urlPublica = urlPublica;
  }

  // Genera un código y un enlace nuevos (anula los anteriores) y los envía por correo.
  // Si el envío falla, lanza el error: el suscriptor lo reporta y la persona puede
  // pedir el reenvío.
  async emitirYEnviar(cuenta) {
    const codigo = codigoNumerico(6);
    const token = tokenAleatorio(32);
    const { minutosCodigo, horasEnlace } = this.#config;

    await this.#db.transaccion(async (cliente) => {
      await this.#verificaciones.anularPendientes(cuenta.id, cliente);
      await this.#verificaciones.crear(
        { cuentaId: cuenta.id, tipo: 'codigo', hash: hashToken(codigo), minutosVigencia: minutosCodigo },
        cliente
      );
      await this.#verificaciones.crear(
        { cuentaId: cuenta.id, tipo: 'enlace', hash: hashToken(token), minutosVigencia: horasEnlace * 60 },
        cliente
      );
    });

    const enlace = `${this.#urlPublica}/api/auth/verificar?token=${encodeURIComponent(token)}`;
    await this.#emisor.enviarVerificacion({
      para: cuenta.correo,
      nombre: cuenta.nombre,
      codigo,
      enlace,
      minutosCodigo,
      horasEnlace
    });
  }

  async verificarCodigo(datos) {
    const { correo, codigo } = validar(datos, {
      correo: (v) => reglas.correo(v),
      codigo: (v) => reglas.codigoVerificacion(v)
    });
    const { maxIntentos } = this.#config;
    const invalido = AppError.solicitudInvalida('El código no es válido, ya se usó o venció');

    const cuenta = await this.#cuentas.buscarPorCorreo(correo);
    if (!cuenta) throw invalido;
    if (cuenta.verificada) throw AppError.solicitudInvalida('La cuenta ya está verificada');

    const pendiente = await this.#verificaciones.ultimoCodigoPendiente(cuenta.id);
    if (!pendiente) throw invalido;
    if (pendiente.vencido) {
      throw AppError.solicitudInvalida('El código venció. Solicite uno nuevo en /api/auth/reenviar-verificacion');
    }
    if (pendiente.intentos >= maxIntentos) {
      throw AppError.solicitudInvalida(`Se agotaron los ${maxIntentos} intentos de este código. Solicite uno nuevo`);
    }

    // Se reserva el intento antes de comparar, para que no se pueda superar el límite
    const intentos = await this.#verificaciones.registrarIntento(pendiente.id, maxIntentos);
    if (intentos === null) throw invalido;

    if (!igualesSeguro(hashToken(codigo), pendiente.hash)) {
      const restantes = maxIntentos - intentos;
      throw AppError.solicitudInvalida(
        restantes > 0
          ? `El código es incorrecto. Intentos restantes: ${restantes}`
          : 'El código es incorrecto y se agotaron los intentos. Solicite uno nuevo',
        [{ campo: 'codigo', mensaje: 'Código incorrecto' }]
      );
    }

    const verificada = await this.#db.transaccion(async (cliente) => {
      if (!(await this.#verificaciones.marcarUsada(pendiente.id, cliente))) return false;
      await this.#verificaciones.anularPendientes(cuenta.id, cliente);
      await this.#cuentas.marcarVerificada(cuenta.id, cliente);
      return true;
    });
    if (!verificada) throw invalido;

    await this.#eventBus.emitir(EVENTOS.CUENTA_VERIFICADA, { cuentaId: cuenta.id, medio: 'codigo' });
    return { mensaje: 'Cuenta verificada. Ya puede iniciar sesión.' };
  }

  async verificarEnlace(consulta) {
    const { token } = validar(consulta ?? {}, { token: (v) => reglas.tokenOpaco(v, 'token') });

    const cuentaId = await this.#db.transaccion(async (cliente) => {
      const id = await this.#verificaciones.consumirEnlace(hashToken(token), cliente);
      if (!id) return null;
      await this.#verificaciones.anularPendientes(id, cliente);
      await this.#cuentas.marcarVerificada(id, cliente);
      return id;
    });
    if (!cuentaId) {
      throw AppError.solicitudInvalida('El enlace de verificación no es válido, ya se usó o venció');
    }

    await this.#eventBus.emitir(EVENTOS.CUENTA_VERIFICADA, { cuentaId, medio: 'enlace' });
    return { mensaje: 'Cuenta verificada. Ya puede iniciar sesión.' };
  }

  // Reenvía la verificación (anula la anterior). La respuesta es la misma exista o no
  // la cuenta, para no revelar qué correos están registrados.
  async reenviar(datos) {
    const { correo } = validar(datos, { correo: (v) => reglas.correo(v) });
    const respuesta = {
      mensaje: 'Si la cuenta existe y está pendiente de verificación, enviamos un nuevo código y enlace. Revise también la carpeta de spam.'
    };

    const cuenta = await this.#cuentas.buscarPorCorreo(correo);
    if (!cuenta || cuenta.verificada) return respuesta;

    // Protege la cuota de EmailJS (200 correos/mes, 1 por segundo)
    const { segundosEntreReenvios } = this.#config;
    const segundos = await this.#verificaciones.segundosDesdeUltimoEnvio(cuenta.id);
    if (segundos !== null && segundos < segundosEntreReenvios) {
      throw AppError.demasiadasSolicitudes(
        `Espere ${segundosEntreReenvios - segundos} segundos antes de solicitar otro correo`
      );
    }

    const resultados = await this.#eventBus.emitir(EVENTOS.VERIFICACION_SOLICITADA, { cuenta });
    const envio = resultados.find((r) => r.suscriptor === SUSCRIPTORES.CORREO_VERIFICACION);
    if (!envio?.ok) {
      throw envio?.error instanceof AppError
        ? envio.error
        : AppError.servicioExterno('No se pudo enviar el correo de verificación. Intente de nuevo en unos minutos.');
    }
    return respuesta;
  }
}

module.exports = VerificacionService;
