'use strict';

const { Pool, types } = require('pg');
const env = require('./env');
const logger = require('../utils/logger');

// Las columnas DATE se entregan como texto 'AAAA-MM-DD' (sin convertir a Date),
// para que la zona horaria del servidor no cambie el día.
types.setTypeParser(1082, (valor) => valor);

// Patrón Singleton: un único pool de conexiones a PostgreSQL (Supabase) para todo el
// servicio. Crear un pool por petición agotaría las conexiones del pooler de Supabase.
class Database {
  static #instancia = null;
  static #creando = false;

  #pool;

  constructor() {
    if (!Database.#creando) {
      throw new Error('Database es un Singleton: use Database.obtener()');
    }
    const conexion = env.db.url
      ? { connectionString: env.db.url }
      : { host: env.db.host, port: env.db.port, database: env.db.database, user: env.db.user, password: env.db.password };

    this.#pool = new Pool({
      ...conexion,
      // Supabase exige conexión cifrada; su certificado no está en el almacén de Node
      ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
      max: env.db.poolMax,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      application_name: env.servicio
    });

    // Sin este manejador, un error en una conexión inactiva detendría el proceso
    this.#pool.on('error', (error) => {
      logger.error('Error inesperado en una conexión inactiva de PostgreSQL', { error });
    });
  }

  static obtener() {
    if (!Database.#instancia) {
      Database.#creando = true;
      try {
        Database.#instancia = new Database();
      } finally {
        Database.#creando = false;
      }
    }
    return Database.#instancia;
  }

  // Misma firma que un cliente de pg, para que los repositorios acepten el pool o una
  // conexión dentro de una transacción. Las consultas siempre van con parámetros ($1, $2...).
  query(texto, parametros = []) {
    return this.#pool.query(texto, parametros);
  }

  // Ejecuta trabajo(cliente) dentro de BEGIN/COMMIT; si algo falla, hace ROLLBACK
  async transaccion(trabajo) {
    const cliente = await this.#pool.connect();
    try {
      await cliente.query('BEGIN');
      const resultado = await trabajo(cliente);
      await cliente.query('COMMIT');
      return resultado;
    } catch (error) {
      try {
        await cliente.query('ROLLBACK');
      } catch (errorRollback) {
        logger.error('No se pudo revertir la transacción', { error: errorRollback });
      }
      throw error;
    } finally {
      cliente.release();
    }
  }

  async verificarConexion() {
    await this.#pool.query('SELECT 1');
  }

  async cerrar() {
    await this.#pool.end();
  }
}

module.exports = Database;
