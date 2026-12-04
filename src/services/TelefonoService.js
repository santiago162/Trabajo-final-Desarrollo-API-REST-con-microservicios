'use strict';

const AppError = require('../utils/AppError');
const Telefono = require('../models/Telefono');
const { idValido } = require('../utils/validadores');
const { crearCadena } = require('../validations/Eslabon');
const { UsuarioActivoExiste } = require('../validations/eslabones');

// Reglas de negocio de los teléfonos
class TelefonoService {
  #telefonos;
  #personaDelCuerpo; // cadena: la persona enviada en el cuerpo existe (400)
  #personaDeLaRuta; // cadena: la persona de la ruta existe (404)

  constructor({ telefonoRepository, usuarioRepository }) {
    this.#telefonos = telefonoRepository;
    this.#personaDelCuerpo = crearCadena(new UsuarioActivoExiste({ usuarioRepository, estadoHttp: 400 }));
    this.#personaDeLaRuta = crearCadena(new UsuarioActivoExiste({ usuarioRepository, estadoHttp: 404 }));
  }

  async listar() {
    return this.#telefonos.listar();
  }

  async listarPorUsuario(usuarioId) {
    const id = idValido(usuarioId, 'usuarioId');
    await this.#personaDeLaRuta.manejar({ usuarioId: id });
    return this.#telefonos.listarPorUsuario(id);
  }

  async crear(datos) {
    const telefono = Telefono.crear(datos);
    await this.#personaDelCuerpo.manejar({ usuarioId: telefono.usuarioId });
    return this.#telefonos.crear(telefono);
  }

  async actualizar(id, datos) {
    const telefono = await this.#telefonos.buscarPorId(idValido(id));
    if (!telefono) throw AppError.noEncontrado(`El teléfono con id ${id} no existe`);
    const usuarioAnterior = telefono.usuarioId;
    telefono.actualizarCon(datos);
    if (telefono.usuarioId !== usuarioAnterior) {
      await this.#personaDelCuerpo.manejar({ usuarioId: telefono.usuarioId });
    }
    return this.#telefonos.actualizar(telefono);
  }

  async eliminar(id) {
    const telefonoId = idValido(id);
    if (!(await this.#telefonos.buscarPorId(telefonoId))) {
      throw AppError.noEncontrado(`El teléfono con id ${id} no existe`);
    }
    await this.#telefonos.eliminar(telefonoId);
    return { mensaje: 'Teléfono eliminado' };
  }
}

module.exports = TelefonoService;
