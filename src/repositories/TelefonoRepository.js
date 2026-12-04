'use strict';

const Database = require('../config/database');
const Telefono = require('../models/Telefono');

// Solo teléfonos de personas activas
const SELECCION = `SELECT t.id, t.numero_telefono, t.tipo_telefono, t.USUARIO_id AS usuario_id, t.activo
  FROM personal_management.TELEFONO t
  JOIN personal_management.USUARIO u ON u.id = t.USUARIO_id AND u.estado = 1`;

// Patrón Repository: SQL de personal_management.TELEFONO
class TelefonoRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async listar() {
    const { rows } = await this.#db.query(`${SELECCION} ORDER BY t.USUARIO_id, t.id`);
    return rows.map((fila) => Telefono.desdeFila(fila));
  }

  async listarPorUsuario(usuarioId) {
    const { rows } = await this.#db.query(`${SELECCION} WHERE t.USUARIO_id = $1 ORDER BY t.id`, [usuarioId]);
    return rows.map((fila) => Telefono.desdeFila(fila));
  }

  // Teléfonos de varias personas en una sola consulta (evita N+1 en el listado)
  async listarPorUsuarios(usuarioIds) {
    if (usuarioIds.length === 0) return [];
    const { rows } = await this.#db.query(
      `${SELECCION} WHERE t.USUARIO_id = ANY($1::int[]) ORDER BY t.USUARIO_id, t.id`,
      [usuarioIds]
    );
    return rows.map((fila) => Telefono.desdeFila(fila));
  }

  async buscarPorId(id) {
    const { rows } = await this.#db.query(`${SELECCION} WHERE t.id = $1`, [id]);
    return rows[0] ? Telefono.desdeFila(rows[0]) : null;
  }

  async crear(telefono) {
    const { rows } = await this.#db.query(
      `INSERT INTO personal_management.TELEFONO (numero_telefono, tipo_telefono, USUARIO_id, activo)
       VALUES ($1, $2, $3, $4)
       RETURNING id, numero_telefono, tipo_telefono, USUARIO_id AS usuario_id, activo`,
      [telefono.numeroTelefono, telefono.tipoTelefono, telefono.usuarioId, telefono.activo ? 1 : 0]
    );
    return Telefono.desdeFila(rows[0]);
  }

  async actualizar(telefono) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.TELEFONO
       SET numero_telefono = $1, tipo_telefono = $2, USUARIO_id = $3, activo = $4
       WHERE id = $5
       RETURNING id, numero_telefono, tipo_telefono, USUARIO_id AS usuario_id, activo`,
      [telefono.numeroTelefono, telefono.tipoTelefono, telefono.usuarioId, telefono.activo ? 1 : 0, telefono.id]
    );
    return rows[0] ? Telefono.desdeFila(rows[0]) : null;
  }

  async eliminar(id) {
    const { rowCount } = await this.#db.query('DELETE FROM personal_management.TELEFONO WHERE id = $1', [id]);
    return rowCount === 1;
  }
}

module.exports = TelefonoRepository;
