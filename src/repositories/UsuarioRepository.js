'use strict';

const Database = require('../config/database');
const Usuario = require('../models/Usuario');

const COLUMNAS = `id, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido,
  fecha_nacimiento, edad, ciudad_domicilio, estado`;

// Patrón Repository: SQL de personal_management.USUARIO. Devuelve objetos Usuario.
// Las consultas van siempre con parámetros ($1, $2...), nunca concatenando valores.
class UsuarioRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  // Los listados muestran solo las personas activas (estado = 1)
  async listarActivos() {
    const { rows } = await this.#db.query(
      `SELECT ${COLUMNAS} FROM personal_management.USUARIO
       WHERE estado = 1
       ORDER BY primer_apellido, primer_nombre, id`
    );
    return rows.map((fila) => Usuario.desdeFila(fila));
  }

  async buscarActivoPorId(id) {
    const { rows } = await this.#db.query(
      `SELECT ${COLUMNAS} FROM personal_management.USUARIO WHERE id = $1 AND estado = 1`,
      [id]
    );
    return rows[0] ? Usuario.desdeFila(rows[0]) : null;
  }

  async existeActivo(id) {
    const { rows } = await this.#db.query(
      'SELECT 1 FROM personal_management.USUARIO WHERE id = $1 AND estado = 1',
      [id]
    );
    return rows.length > 0;
  }

  // estado = 1 lo fija el servidor; la edad se calcula en el modelo
  async crear(usuario) {
    const { rows } = await this.#db.query(
      `INSERT INTO personal_management.USUARIO
         (primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, edad, ciudad_domicilio, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 1)
       RETURNING ${COLUMNAS}`,
      [
        usuario.primerNombre,
        usuario.segundoNombre,
        usuario.primerApellido,
        usuario.segundoApellido,
        usuario.fechaNacimiento,
        usuario.edad,
        usuario.ciudadDomicilio
      ]
    );
    return Usuario.desdeFila(rows[0]);
  }

  async actualizar(usuario) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.USUARIO
       SET primer_nombre = $1, segundo_nombre = $2, primer_apellido = $3, segundo_apellido = $4,
           fecha_nacimiento = $5, edad = $6, ciudad_domicilio = $7
       WHERE id = $8 AND estado = 1
       RETURNING ${COLUMNAS}`,
      [
        usuario.primerNombre,
        usuario.segundoNombre,
        usuario.primerApellido,
        usuario.segundoApellido,
        usuario.fechaNacimiento,
        usuario.edad,
        usuario.ciudadDomicilio,
        usuario.id
      ]
    );
    return rows[0] ? Usuario.desdeFila(rows[0]) : null;
  }

  // Borrado lógico: estado = 0. Devuelve false si no existía o ya estaba eliminada.
  async desactivar(id) {
    const { rowCount } = await this.#db.query(
      'UPDATE personal_management.USUARIO SET estado = 0 WHERE id = $1 AND estado = 1',
      [id]
    );
    return rowCount === 1;
  }
}

module.exports = UsuarioRepository;
