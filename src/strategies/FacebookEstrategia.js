'use strict';

const crypto = require('node:crypto');
const OAuthEstrategia = require('./OAuthEstrategia');
const OAuthError = require('../utils/OAuthError');

// Estrategia de ingreso con Facebook (Facebook Login, OAuth 2.0).
// Solo pide los datos necesarios: email public_profile.
class FacebookEstrategia extends OAuthEstrategia {
  #config;

  constructor({ config, ...dependencias }) {
    super(dependencias);
    this.#config = config;
  }

  get metodo() {
    return 'facebook';
  }

  get nombreVisible() {
    return 'Facebook';
  }

  get configurada() {
    return Boolean(this.#config.appId && this.#config.appSecret);
  }

  get #version() {
    return this.#config.version ? `/${this.#config.version}` : '';
  }

  urlAutorizacion(state) {
    const url = new URL(`https://www.facebook.com${this.#version}/dialog/oauth`);
    url.search = new URLSearchParams({
      client_id: this.#config.appId,
      redirect_uri: this.#config.callbackUrl,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
      // Si antes negó el permiso de correo, Facebook lo vuelve a pedir
      auth_type: 'rerequest'
    }).toString();
    return url.toString();
  }

  async intercambiarCodigo(codigo) {
    const url = new URL(`https://graph.facebook.com${this.#version}/oauth/access_token`);
    url.search = new URLSearchParams({
      client_id: this.#config.appId,
      client_secret: this.#config.appSecret,
      redirect_uri: this.#config.callbackUrl,
      code: codigo
    }).toString();
    const datos = await this.solicitarJson(url, { headers: { Accept: 'application/json' } });
    if (!datos.access_token) {
      throw new OAuthError('proveedor_rechazo', 'Facebook no entregó el token de acceso', 502);
    }
    return datos;
  }

  async obtenerPerfil({ access_token: accessToken }) {
    // appsecret_proof demuestra a Facebook que la llamada sale del servidor con el secreto
    const prueba = crypto.createHmac('sha256', this.#config.appSecret).update(accessToken).digest('hex');
    const url = new URL(`https://graph.facebook.com${this.#version}/me`);
    url.search = new URLSearchParams({ fields: 'id,name,email', access_token: accessToken, appsecret_proof: prueba }).toString();
    return this.solicitarJson(url, { headers: { Accept: 'application/json' } });
  }
}

module.exports = FacebookEstrategia;
