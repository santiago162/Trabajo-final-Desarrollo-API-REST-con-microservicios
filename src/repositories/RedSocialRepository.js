'use strict';

const Database = require('../config/database');
const RedSocial = require('../models/RedSocial');

// Patrón Repository: SQL de personal_management.RED_SOCIAL
class RedSocialRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async listar() {
    const { rows } = await this.#db.query('SELECT id, nombre, url FROM personal_management.RED_SOCIAL ORDER BY nombre');
    return rows.map((fila) => RedSocial.desdeFila(fila));
  }

  async buscarPorId(id) {
    const { rows } = await this.#db.query('SELECT id, nombre, url FROM personal_management.RED_SOCIAL WHERE id = $1', [id]);
    return rows[0] ? RedSocial.desdeFila(rows[0]) : null;
  }

  async existe(id) {
    const { rows } = await this.#db.query('SELECT 1 FROM personal_management.RED_SOCIAL WHERE id = $1', [id]);
    return rows.length > 0;
  }

  // ¿Hay otra red con el mismo nombre (sin distinguir mayúsculas)?
  async existeNombre(nombre, excluirId = null) {
    const { rows } = await this.#db.query(
      `SELECT 1 FROM personal_management.RED_SOCIAL
       WHERE LOWER(nombre) = LOWER($1) AND ($2::int IS NULL OR id <> $2::int)`,
      [nombre, excluirId]
    );
    return rows.length > 0;
  }

  async contarPerfiles(id) {
    const { rows } = await this.#db.query(
      'SELECT COUNT(*)::int AS total FROM personal_management.PERFIL_SOCIAL WHERE RED_SOCIAL_id = $1',
      [id]
    );
    return rows[0].total;
  }

  async crear(red) {
    const { rows } = await this.#db.query(
      'INSERT INTO personal_management.RED_SOCIAL (nombre, url) VALUES ($1, $2) RETURNING id, nombre, url',
      [red.nombre, red.url]
    );
    return RedSocial.desdeFila(rows[0]);
  }

  async actualizar(red) {
    const { rows } = await this.#db.query(
      'UPDATE personal_management.RED_SOCIAL SET nombre = $1, url = $2 WHERE id = $3 RETURNING id, nombre, url',
      [red.nombre, red.url, red.id]
    );
    return rows[0] ? RedSocial.desdeFila(rows[0]) : null;
  }

  async eliminar(id) {
    const { rowCount } = await this.#db.query('DELETE FROM personal_management.RED_SOCIAL WHERE id = $1', [id]);
    return rowCount === 1;
  }
}

module.exports = RedSocialRepository;
