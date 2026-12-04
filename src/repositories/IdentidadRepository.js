'use strict';

const Database = require('../config/database');

// Patrón Repository: identidades de Google y Facebook (authentication.IDENTIDAD_PROVEEDOR)
class IdentidadRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async buscar(proveedor, proveedorUsuarioId, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      `SELECT id, CUENTA_id AS cuenta_id, proveedor, proveedor_usuario_id, correo
       FROM authentication.IDENTIDAD_PROVEEDOR
       WHERE proveedor = $1 AND proveedor_usuario_id = $2`,
      [proveedor, proveedorUsuarioId]
    );
    return rows[0] ?? null;
  }

  async vincular({ cuentaId, proveedor, proveedorUsuarioId, correo }, ejecutor = this.#db) {
    await ejecutor.query(
      `INSERT INTO authentication.IDENTIDAD_PROVEEDOR (CUENTA_id, proveedor, proveedor_usuario_id, correo)
       VALUES ($1, $2, $3, $4)`,
      [cuentaId, proveedor, proveedorUsuarioId, correo]
    );
  }
}

module.exports = IdentidadRepository;
