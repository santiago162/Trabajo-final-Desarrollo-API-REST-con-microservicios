'use strict';

const Database = require('../config/database');
const PerfilSocial = require('../models/PerfilSocial');

// Perfiles de personas activas, con el nombre de la red y de la persona (JOIN)
const SELECCION = `SELECT p.RED_SOCIAL_id AS red_social_id, p.USUARIO_id AS usuario_id, p.url_perfil,
    r.nombre AS red_nombre, r.url AS red_url,
    CONCAT_WS(' ', u.primer_nombre, u.segundo_nombre, u.primer_apellido, u.segundo_apellido) AS nombre_usuario
  FROM personal_management.PERFIL_SOCIAL p
  JOIN personal_management.RED_SOCIAL r ON r.id = p.RED_SOCIAL_id
  JOIN personal_management.USUARIO u ON u.id = p.USUARIO_id AND u.estado = 1`;

// Patrón Repository: SQL de personal_management.PERFIL_SOCIAL (llave compuesta)
class PerfilSocialRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async listar() {
    const { rows } = await this.#db.query(`${SELECCION} ORDER BY p.USUARIO_id, r.nombre`);
    return rows.map((fila) => PerfilSocial.desdeFila(fila));
  }

  async listarPorUsuario(usuarioId) {
    const { rows } = await this.#db.query(`${SELECCION} WHERE p.USUARIO_id = $1 ORDER BY r.nombre`, [usuarioId]);
    return rows.map((fila) => PerfilSocial.desdeFila(fila));
  }

  async listarPorUsuarios(usuarioIds) {
    if (usuarioIds.length === 0) return [];
    const { rows } = await this.#db.query(
      `${SELECCION} WHERE p.USUARIO_id = ANY($1::int[]) ORDER BY p.USUARIO_id, r.nombre`,
      [usuarioIds]
    );
    return rows.map((fila) => PerfilSocial.desdeFila(fila));
  }

  async buscar(redSocialId, usuarioId) {
    const { rows } = await this.#db.query(`${SELECCION} WHERE p.RED_SOCIAL_id = $1 AND p.USUARIO_id = $2`, [
      redSocialId,
      usuarioId
    ]);
    return rows[0] ? PerfilSocial.desdeFila(rows[0]) : null;
  }

  async existe(redSocialId, usuarioId) {
    const { rows } = await this.#db.query(
      'SELECT 1 FROM personal_management.PERFIL_SOCIAL WHERE RED_SOCIAL_id = $1 AND USUARIO_id = $2',
      [redSocialId, usuarioId]
    );
    return rows.length > 0;
  }

  async crear(perfil) {
    await this.#db.query(
      'INSERT INTO personal_management.PERFIL_SOCIAL (RED_SOCIAL_id, USUARIO_id, url_perfil) VALUES ($1, $2, $3)',
      [perfil.redSocialId, perfil.usuarioId, perfil.urlPerfil]
    );
    return this.buscar(perfil.redSocialId, perfil.usuarioId);
  }

  async actualizar(perfil) {
    const { rowCount } = await this.#db.query(
      'UPDATE personal_management.PERFIL_SOCIAL SET url_perfil = $1 WHERE RED_SOCIAL_id = $2 AND USUARIO_id = $3',
      [perfil.urlPerfil, perfil.redSocialId, perfil.usuarioId]
    );
    return rowCount === 1 ? this.buscar(perfil.redSocialId, perfil.usuarioId) : null;
  }

  async eliminar(redSocialId, usuarioId) {
    const { rowCount } = await this.#db.query(
      'DELETE FROM personal_management.PERFIL_SOCIAL WHERE RED_SOCIAL_id = $1 AND USUARIO_id = $2',
      [redSocialId, usuarioId]
    );
    return rowCount === 1;
  }
}

module.exports = PerfilSocialRepository;
