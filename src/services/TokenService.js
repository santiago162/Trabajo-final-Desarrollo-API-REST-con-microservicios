'use strict';

const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Emisión y verificación del JWT. Los tres métodos de ingreso entregan el mismo token:
// identificador de la cuenta (sub), correo y vencimiento (exp), firmado con HS256.
// Los otros microservicios lo verifican con el mismo JWT_SECRET.
class TokenService {
  #secreto;
  #expiraEn;
  #emisor;

  constructor({ secreto, expiraEn, emisor }) {
    this.#secreto = secreto;
    this.#expiraEn = expiraEn;
    this.#emisor = emisor;
  }

  emitir(cuenta, metodo) {
    const token = jwt.sign({ correo: cuenta.correo, nombre: cuenta.nombre, metodo }, this.#secreto, {
      algorithm: 'HS256',
      subject: String(cuenta.id),
      expiresIn: this.#expiraEn,
      issuer: this.#emisor
    });
    const { exp } = jwt.decode(token);
    return { token, tipo: 'Bearer', expiraEn: new Date(exp * 1000).toISOString() };
  }

  verificar(token) {
    try {
      const datos = jwt.verify(token, this.#secreto, { algorithms: ['HS256'], issuer: this.#emisor });
      if (!datos.sub || !datos.correo) throw new Error('Token sin los datos de la cuenta');
      return { id: Number(datos.sub), correo: datos.correo, nombre: datos.nombre, metodo: datos.metodo };
    } catch (error) {
      throw AppError.noAutorizado(error.name === 'TokenExpiredError' ? 'El token expiró. Inicie sesión de nuevo' : 'El token no es válido');
    }
  }
}

module.exports = TokenService;
