'use strict';

const crypto = require('node:crypto');

// Páginas HTML mínimas para lo que se abre en un navegador: el enlace de verificación
// del correo y el resultado de Google/Facebook. El resto de la API responde JSON.

const escaparHtml = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ESTILOS = `
  :root { color-scheme: light dark; --acento: #2563eb; --ok: #15803d; --error: #b91c1c; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
         font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
         background: Canvas; color: CanvasText; }
  .tarjeta { width: min(560px, 100%); border: 1px solid color-mix(in srgb, CanvasText 15%, transparent);
             border-radius: 12px; padding: 28px; }
  h1 { font-size: 1.35rem; margin: 0 0 8px; }
  .ok { color: var(--ok); } .error { color: var(--error); }
  code, pre { font-family: ui-monospace, Consolas, monospace; }
  .codigo { display: block; margin: 12px 0; padding: 12px; border-radius: 8px; word-break: break-all;
            background: color-mix(in srgb, CanvasText 7%, transparent); }
  pre { white-space: pre-wrap; word-break: break-all; padding: 12px; border-radius: 8px;
        background: color-mix(in srgb, CanvasText 7%, transparent); max-height: 320px; overflow: auto; }
  button { font: inherit; padding: 10px 16px; border: 0; border-radius: 8px; background: var(--acento);
           color: white; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
  .nota { font-size: .9rem; opacity: .75; }
`;

function documento({ titulo, cuerpo, nonce, script = '' }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${escaparHtml(titulo)}</title>
<style nonce="${nonce}">${ESTILOS}</style>
</head>
<body>
<main class="tarjeta">
${cuerpo}
</main>
${script ? `<script nonce="${nonce}">${script}</script>` : ''}
</body>
</html>`;
}

// Envía la página con una política de seguridad estricta: solo se ejecutan el estilo y
// el script que llevan el nonce de esta respuesta.
function enviarPagina(res, estado, generarHtml) {
  const nonce = crypto.randomBytes(16).toString('base64');
  res
    .status(estado)
    .set(
      'Content-Security-Policy',
      `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
    )
    .set('Cache-Control', 'no-store')
    .type('html')
    .send(generarHtml(nonce));
}

function paginaMensaje({ titulo, mensaje, exito }) {
  return (nonce) =>
    documento({
      titulo,
      nonce,
      cuerpo: `<h1 class="${exito ? 'ok' : 'error'}">${escaparHtml(titulo)}</h1>
<p>${escaparHtml(mensaje)}</p>`
    });
}

// Página de APP_REDIRECT_URL en la entrega: muestra el código de un solo uso y permite
// canjearlo por el JWT desde el navegador (POST /api/auth/oauth/token).
function paginaResultadoOAuth({ codigo, error, mensaje }) {
  if (!codigo) {
    return (nonce) =>
      documento({
        titulo: 'Inicio de sesión no completado',
        nonce,
        cuerpo: `<h1 class="error">Inicio de sesión no completado</h1>
<p>${escaparHtml(mensaje || 'No se recibió ningún código.')}</p>
${error ? `<p class="nota">Código de error: <code>${escaparHtml(error)}</code></p>` : ''}`
      });
  }

  // El script lee el código del DOM: no se interpola nada dentro del JavaScript
  const script = `
const boton = document.getElementById('canjear');
const salida = document.getElementById('salida');
boton.addEventListener('click', async () => {
  boton.disabled = true;
  salida.hidden = false;
  salida.textContent = 'Canjeando...';
  try {
    const respuesta = await fetch('/api/auth/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo: document.getElementById('codigo').textContent.trim() })
    });
    salida.textContent = 'HTTP ' + respuesta.status + ' ' + JSON.stringify(await respuesta.json(), null, 2);
  } catch (e) {
    salida.textContent = 'No se pudo contactar el servicio: ' + e.message;
  }
});`;

  return (nonce) =>
    documento({
      titulo: 'Código de inicio de sesión recibido',
      nonce,
      script,
      cuerpo: `<h1 class="ok">Inicio de sesión correcto</h1>
<p>Código de un solo uso (vence en 5 minutos):</p>
<code class="codigo" id="codigo">${escaparHtml(codigo)}</code>
<p class="nota">La app lo cambia por el token en <code>POST /api/auth/oauth/token</code>. Para probar desde el navegador:</p>
<button id="canjear" type="button">Canjear código por el token</button>
<pre id="salida" hidden></pre>`
    });
}

module.exports = { enviarPagina, paginaMensaje, paginaResultadoOAuth, documento, escaparHtml };
