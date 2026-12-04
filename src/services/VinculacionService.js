'use strict';

// Resuelve qué cuenta corresponde a un perfil de Google o Facebook. Regla: una sola
// cuenta por correo.
//   - Si la identidad del proveedor ya existe, se usa su cuenta.
//   - Si el correo ya tiene cuenta, la identidad se vincula a ella. Si esa cuenta no
//     estaba verificada, se anula su contraseña (y sus códigos pendientes) para que
//     nadie se apropie de un correo ajeno; el proveedor ya confirmó el correo.
//   - Si no existe, se crea una cuenta verificada y sin contraseña.
// Todo ocurre en una transacción para no dejar cuentas a medio vincular.
class VinculacionService {
  #db;
  #cuentas;
  #identidades;
  #verificaciones;

  constructor({ db, cuentaRepository, identidadRepository, verificacionRepository }) {
    this.#db = db;
    this.#cuentas = cuentaRepository;
    this.#identidades = identidadRepository;
    this.#verificaciones = verificacionRepository;
  }

  async resolverCuenta(perfil) {
    return this.#db.transaccion(async (cliente) => {
      const identidad = await this.#identidades.buscar(perfil.proveedor, perfil.proveedorId, cliente);
      if (identidad) {
        const cuenta = await this.#cuentas.buscarPorId(identidad.cuenta_id, cliente);
        if (cuenta) return cuenta;
      }

      let cuenta = await this.#cuentas.buscarPorCorreoParaActualizar(perfil.correo, cliente);
      if (cuenta) {
        if (!cuenta.verificada) {
          await this.#cuentas.anularContrasenaYVerificar(cuenta.id, cliente);
          await this.#verificaciones.anularPendientes(cuenta.id, cliente);
        }
      } else {
        cuenta = await this.#cuentas.crear(
          { correo: perfil.correo, nombre: perfil.nombre, passwordHash: null, verificada: true },
          cliente
        );
      }

      await this.#identidades.vincular(
        { cuentaId: cuenta.id, proveedor: perfil.proveedor, proveedorUsuarioId: perfil.proveedorId, correo: perfil.correo },
        cliente
      );
      return this.#cuentas.buscarPorId(cuenta.id, cliente);
    });
  }
}

module.exports = VinculacionService;
