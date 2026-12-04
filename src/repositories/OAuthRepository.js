'use strict';

const Database = require('../config/database');

// Patrón Repository: parámetros state de OAuth y códigos de intercambio de un solo uso.
// Se guardan en la base de datos (no en memoria) porque el servicio puede reiniciarse
// o atender con varias instancias en Render/Vercel.
class OAuthRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async guardarEstado({ hash, proveedor, minutosVigencia }) {
    await this.#db.query(
      `INSERT INTO authentication.OAUTH_ESTADO (hash, proveedor, expira_en)
       VALUES ($1, $2, NOW() + make_interval(mins => $3))`,
      [hash, proveedor, minutosVigencia]
    );
  }

  // Marca el state como usado solo si existe, es del mismo proveedor y no ha vencido
  async consumirEstado({ hash, proveedor }) {
    const { rowCount } = await this.#db.query(
      `UPDATE authentication.OAUTH_ESTADO SET usado_en = NOW()
       WHERE hash = $1 AND proveedor = $2 AND usado_en IS NULL AND expira_en > NOW()`,
      [hash, proveedor]
    );
    return rowCount === 1;
  }

  async guardarCodigoIntercambio({ hash, cuentaId, proveedor, minutosVigencia }) {
    await this.#db.query(
      `INSERT INTO authentication.CODIGO_INTERCAMBIO (hash, CUENTA_id, proveedor, expira_en)
       VALUES ($1, $2, $3, NOW() + make_interval(mins => $4))`,
      [hash, cuentaId, proveedor, minutosVigencia]
    );
  }

  // Devuelve { cuentaId, proveedor } si el código existía y estaba vigente; null si no
  async consumirCodigoIntercambio(hash) {
    const { rows } = await this.#db.query(
      `UPDATE authentication.CODIGO_INTERCAMBIO SET usado_en = NOW()
       WHERE hash = $1 AND usado_en IS NULL AND expira_en > NOW()
       RETURNING CUENTA_id AS cuenta_id, proveedor`,
      [hash]
    );
    return rows[0] ? { cuentaId: rows[0].cuenta_id, proveedor: rows[0].proveedor } : null;
  }

  // Limpieza de registros vencidos hace más de un día (se llama de vez en cuando)
  async eliminarVencidos() {
    await this.#db.query(`DELETE FROM authentication.OAUTH_ESTADO WHERE expira_en < NOW() - INTERVAL '1 day'`);
    await this.#db.query(`DELETE FROM authentication.CODIGO_INTERCAMBIO WHERE expira_en < NOW() - INTERVAL '1 day'`);
  }
}

module.exports = OAuthRepository;
