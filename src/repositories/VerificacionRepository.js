'use strict';

const Database = require('../config/database');

// Patrón Repository: códigos y enlaces de verificación (authentication.VERIFICACION_CORREO).
// Las operaciones de consumo son un único UPDATE condicional, así dos peticiones
// simultáneas no pueden usar el mismo código ni pasarse del límite de intentos.
class VerificacionRepository {
  #db;

  constructor(db = Database.obtener()) {
    this.#db = db;
  }

  async anularPendientes(cuentaId, ejecutor = this.#db) {
    await ejecutor.query(
      `UPDATE authentication.VERIFICACION_CORREO SET anulada = TRUE
       WHERE CUENTA_id = $1 AND usada_en IS NULL AND anulada = FALSE`,
      [cuentaId]
    );
  }

  async crear({ cuentaId, tipo, hash, minutosVigencia }, ejecutor = this.#db) {
    await ejecutor.query(
      `INSERT INTO authentication.VERIFICACION_CORREO (CUENTA_id, tipo, hash, expira_en)
       VALUES ($1, $2, $3, NOW() + make_interval(mins => $4))`,
      [cuentaId, tipo, hash, minutosVigencia]
    );
  }

  // Último código sin usar ni anular (vencido o no, para poder explicar el motivo)
  async ultimoCodigoPendiente(cuentaId, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      `SELECT id, hash, intentos, expira_en, (expira_en <= NOW()) AS vencido
       FROM authentication.VERIFICACION_CORREO
       WHERE CUENTA_id = $1 AND tipo = 'codigo' AND usada_en IS NULL AND anulada = FALSE
       ORDER BY creada_en DESC, id DESC
       LIMIT 1`,
      [cuentaId]
    );
    return rows[0] ?? null;
  }

  // Reserva un intento antes de comparar. Devuelve null si ya no quedan intentos o el
  // código dejó de estar vigente.
  async registrarIntento(id, maxIntentos, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      `UPDATE authentication.VERIFICACION_CORREO SET intentos = intentos + 1
       WHERE id = $1 AND intentos < $2 AND usada_en IS NULL AND anulada = FALSE AND expira_en > NOW()
       RETURNING intentos`,
      [id, maxIntentos]
    );
    return rows[0]?.intentos ?? null;
  }

  async marcarUsada(id, ejecutor = this.#db) {
    const { rowCount } = await ejecutor.query(
      `UPDATE authentication.VERIFICACION_CORREO SET usada_en = NOW()
       WHERE id = $1 AND usada_en IS NULL AND anulada = FALSE`,
      [id]
    );
    return rowCount === 1;
  }

  // Consume un enlace vigente en una sola operación; devuelve el id de la cuenta o null
  async consumirEnlace(hash, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      `UPDATE authentication.VERIFICACION_CORREO SET usada_en = NOW()
       WHERE hash = $1 AND tipo = 'enlace' AND usada_en IS NULL AND anulada = FALSE AND expira_en > NOW()
       RETURNING CUENTA_id AS cuenta_id`,
      [hash]
    );
    return rows[0]?.cuenta_id ?? null;
  }

  // Segundos desde el último envío, para limitar los reenvíos (cuota de EmailJS)
  async segundosDesdeUltimoEnvio(cuentaId, ejecutor = this.#db) {
    const { rows } = await ejecutor.query(
      `SELECT EXTRACT(EPOCH FROM (NOW() - MAX(creada_en)))::int AS segundos
       FROM authentication.VERIFICACION_CORREO WHERE CUENTA_id = $1`,
      [cuentaId]
    );
    return rows[0]?.segundos ?? null;
  }
}

module.exports = VerificacionRepository;
