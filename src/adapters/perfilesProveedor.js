'use strict';

const PerfilExterno = require('../models/PerfilExterno');

// Patrón Adapter: Google y Facebook describen a la persona con campos distintos
// (sub/email_verified/given_name frente a id/email/name). Cada adaptador convierte la
// respuesta de su proveedor al mismo PerfilExterno, de modo que la vinculación de
// cuentas no depende del proveedor.

// Respuesta de https://openidconnect.googleapis.com/v1/userinfo
class GooglePerfilAdapter {
  adaptar(datos) {
    const nombre = datos.name || [datos.given_name, datos.family_name].filter(Boolean).join(' ');
    return new PerfilExterno({
      proveedor: 'google',
      proveedorId: datos.sub,
      correo: datos.email,
      nombre,
      correoVerificado: datos.email_verified === true || datos.email_verified === 'true'
    });
  }
}

// Respuesta de https://graph.facebook.com/me?fields=id,name,email
// Facebook solo entrega el correo si la persona lo tiene confirmado y aceptó el permiso.
class FacebookPerfilAdapter {
  adaptar(datos) {
    return new PerfilExterno({
      proveedor: 'facebook',
      proveedorId: datos.id,
      correo: datos.email,
      nombre: datos.name,
      correoVerificado: Boolean(datos.email)
    });
  }
}

module.exports = { GooglePerfilAdapter, FacebookPerfilAdapter };
