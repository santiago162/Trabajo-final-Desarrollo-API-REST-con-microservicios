'use strict';

const Database = require('../config/database');
const Cuenta = require('../models/Cuenta');

// Patrón Repository: todo el SQL de authentication.CUENTA vive aquí. Los servicios
// trabajan con objetos Cuenta y no saben cómo se guardan.
// Cada método acepta un "ejecutor" opcional para participar en una transacción.
class CuentaRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async #conProveedores(fila, ejecutor) {
    if (!fila) return null;
    const { rows } = await ejecutor.query(
      'SELECT proveedor FROM authentication.IDENTIDAD_PROVEEDOR WHERE CUENTA_id = $1 ORDER BY proveedor',
      [fila.id]
    );
    return Cuenta.desdeFila(fila, rows.map((r) => r.proveedor));
  }

  async buscarPorCorreo(correo, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      'SELECT id, correo, nombre, password, verificada, creada_en FROM authentication.CUENTA WHERE correo = $1',
      [correo]
    );
    return this.#conProveedores(rows[0], ejecutor);
  }

  // Igual que buscarPorCorreo, pero bloquea la fila hasta el final de la transacción
  async buscarPorCorreoParaActualizar(correo, ejecutor) {
    const { rows } = await ejecutor.query(
      'SELECT id, correo, nombre, password, verificada, creada_en FROM authentication.CUENTA WHERE correo = $1 FOR UPDATE',
      [correo]
    );
    return this.#conProveedores(rows[0], ejecutor);
  }

  async buscarPorId(id, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      'SELECT id, correo, nombre, password, verificada, creada_en FROM authentication.CUENTA WHERE id = $1',
      [id]
    );
    return this.#conProveedores(rows[0], ejecutor);
  }

  async crear({ correo, nombre, passwordHash = null, verificada = false }, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      `INSERT INTO authentication.CUENTA (correo, nombre, password, verificada)
       VALUES ($1, $2, $3, $4)
       RETURNING id, correo, nombre, password, verificada, creada_en`,
      [correo, nombre, passwordHash, verificada]
    );
    return Cuenta.desdeFila(rows[0]);
  }

  async marcarVerificada(id, ejecutor = this.#db) {
    await ejecutor.query(
      'UPDATE authentication.CUENTA SET verificada = TRUE, actualizada_en = NOW() WHERE id = $1',
      [id]
    );
  }

  // Al vincular Google/Facebook a una cuenta que nunca se verificó, se anula su
  // contraseña: quien registró el correo sin ser su dueño pierde el acceso.
  async anularContrasenaYVerificar(id, ejecutor = this.#db) {
    await ejecutor.query(
      'UPDATE authentication.CUENTA SET password = NULL, verificada = TRUE, actualizada_en = NOW() WHERE id = $1',
      [id]
    );
  }
}

module.exports = CuentaRepository;
