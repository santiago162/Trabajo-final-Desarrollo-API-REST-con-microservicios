'use strict';

const AppError = require('../utils/AppError');
const Usuario = require('../models/Usuario');
const { idValido } = require('../utils/validadores');

// Reglas de negocio de las personas
class UsuarioService {
  #usuarios;
  #telefonos;
  #perfiles;

  constructor({ usuarioRepository, telefonoRepository, perfilSocialRepository }) {
    this.#usuarios = usuarioRepository;
    this.#telefonos = telefonoRepository;
    this.#perfiles = perfilSocialRepository;
  }

  // Une a cada persona con sus teléfonos y perfiles (tres consultas en total)
  async #conDetalle(usuarios) {
    const ids = usuarios.map((u) => u.id);
    const [telefonos, perfiles] = await Promise.all([
      this.#telefonos.listarPorUsuarios(ids),
      this.#perfiles.listarPorUsuarios(ids)
    ]);
    const porId = new Map(usuarios.map((u) => [u.id, u]));
    telefonos.forEach((t) => porId.get(t.usuarioId)?.agregarTelefono(t));
    perfiles.forEach((p) => porId.get(p.usuarioId)?.agregarPerfilSocial(p));
    return usuarios;
  }

  // Personas activas, cada una con sus teléfonos y perfiles. Lo usa la app y también
  // srv-reportes, que así obtiene todo lo que necesita en una sola llamada.
  async listar() {
    return this.#conDetalle(await this.#usuarios.listarActivos());
  }

  async obtener(id) {
    const usuario = await this.#usuarios.buscarActivoPorId(idValido(id));
    if (!usuario) throw AppError.noEncontrado(`La persona con id ${id} no existe o fue eliminada`);
    const [conDetalle] = await this.#conDetalle([usuario]);
    return conDetalle;
  }

  async crear(datos) {
    const usuario = Usuario.crear(datos);
    return this.#usuarios.crear(usuario);
  }

  async actualizar(id, datos) {
    const usuario = await this.#usuarios.buscarActivoPorId(idValido(id));
    if (!usuario) throw AppError.noEncontrado(`La persona con id ${id} no existe o fue eliminada`);
    usuario.actualizarCon(datos);
    const actualizado = await this.#usuarios.actualizar(usuario);
    if (!actualizado) throw AppError.noEncontrado(`La persona con id ${id} no existe o fue eliminada`);
    const [conDetalle] = await this.#conDetalle([actualizado]);
    return conDetalle;
  }

  // Borrado lógico (estado = 0)
  async eliminar(id) {
    const eliminado = await this.#usuarios.desactivar(idValido(id));
    if (!eliminado) throw AppError.noEncontrado(`La persona con id ${id} no existe o ya fue eliminada`);
    return { mensaje: 'Persona eliminada' };
  }
}

module.exports = UsuarioService;
