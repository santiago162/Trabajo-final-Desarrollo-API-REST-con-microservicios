'use strict';

const OAuthEstrategia = require('./OAuthEstrategia');
const OAuthError = require('../utils/OAuthError');

const URL_AUTORIZACION = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo';

// Estrategia de ingreso con Google (OpenID Connect sobre OAuth 2.0).
// Solo pide los datos necesarios: openid email profile.
class GoogleEstrategia extends OAuthEstrategia {
  #config;

  constructor({ config, ...dependencias }) {
    super(dependencias);
    this.#config = config;
  }

  get metodo() {
    return 'google';
  }

  get nombreVisible() {
    return 'Google';
  }

  get configurada() {
    return Boolean(this.#config.clientId && this.#config.clientSecret);
  }

  urlAutorizacion(state) {
    const url = new URL(URL_AUTORIZACION);
    url.search = new URLSearchParams({
      client_id: this.#config.clientId,
      redirect_uri: this.#config.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
      access_type: 'online'
    }).toString();
    return url.toString();
  }

  async intercambiarCodigo(codigo) {
    const datos = await this.solicitarJson(URL_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        code: codigo,
        client_id: this.#config.clientId,
        client_secret: this.#config.clientSecret,
        redirect_uri: this.#config.callbackUrl,
        grant_type: 'authorization_code'
      })
    });
    if (!datos.access_token) {
      throw new OAuthError('proveedor_rechazo', 'Google no entregó el token de acceso', 502);
    }
    return datos;
  }

  async obtenerPerfil({ access_token: accessToken }) {
    return this.solicitarJson(URL_USERINFO, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
    });
  }
}

module.exports = GoogleEstrategia;
