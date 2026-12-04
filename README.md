# srv-autenticacion

Microservicio de autenticación del sistema de gestión de personal. Registra cuentas con correo verificado (EmailJS), inicia sesión con correo, Google o Facebook (OAuth 2.0, flujo Authorization Code) y emite el JWT que aceptan los otros dos servicios.

La documentación completa del proyecto (arquitectura, despliegue, Postman, patrones) está en el README de la rama `main`.

## Ejecución local

```bash
cp .env.example .env    # complete las variables
npm install
npm run dev             # o npm start
```

Requiere Node.js 20.12 o superior y el esquema `authentication` creado con `parametrization/01_authentication.sql` (rama `main`).

Sin credenciales de EmailJS puede usar `EMAIL_PROVEEDOR=consola` en desarrollo: el código y el enlace de verificación se escriben en el log del servicio en vez de enviarse. En producción (`NODE_ENV=production`) siempre se usa EmailJS.

## Endpoints

| Método y ruta | Entrada | Respuesta |
|---|---|---|
| `GET /` | — | 200, servicio activo |
| `GET /salud` | — | 200 si la base de datos responde, 503 si no |
| `POST /api/auth/registro` | `correo`, `password`, `nombre` | 201 y envío de la verificación. 400 datos inválidos. 409 correo existente |
| `POST /api/auth/verificar` | `correo`, `codigo` | 200. 400 si es inválido, ya se usó, venció o se agotaron los 5 intentos |
| `GET /api/auth/verificar?token=` | `token` del enlace | 200 (página si lo abre un navegador, JSON si no). 400 si es inválido, usado o vencido |
| `POST /api/auth/reenviar-verificacion` | `correo` | 200 (anula la verificación anterior). 429 si se pide antes de 60 s. 502/503 si falla el envío |
| `POST /api/auth/login` | `correo`, `password` | 200 con el token. 401 credenciales incorrectas. 403 cuenta sin verificar |
| `GET /api/auth/google` · `/google/callback` | — | Redirección a Google y regreso a `APP_REDIRECT_URL?codigo=` |
| `GET /api/auth/facebook` · `/facebook/callback` | — | Redirección a Facebook y regreso a `APP_REDIRECT_URL?codigo=` |
| `POST /api/auth/oauth/token` | `codigo` | 200 con el token. 401 si el código es inválido, ya se usó o venció |
| `GET /api/auth/oauth/resultado` | `codigo` (query) | 200 mostrando el código para probar sin la app |
| `GET /api/auth/perfil` | `Authorization: Bearer <token>` | 200 con la cuenta, sin datos sensibles. 401 sin token válido |

Errores: `{ "error": "mensaje", "detalles": [{ "campo": "...", "mensaje": "..." }] }`.

## Estructura

```
src/
├── index.js                 arranque del servidor
├── app.js                   Express: seguridad, CORS, rutas, errores
├── contenedor.js            composición de dependencias
├── config/                  env.js (variables), database.js (pool Singleton)
├── routes/                  rutas
├── middleware/              JWT, registro de peticiones, manejador de errores
├── controllers/             HTTP <-> servicios
├── services/                reglas de negocio (registro, verificación, OAuth, JWT)
├── strategies/              Strategy + Factory Method de los métodos de ingreso
├── adapters/                Adapter de perfiles de Google y Facebook
├── events/                  Observer (EventBus y suscriptores)
├── email/                   envío con EmailJS
├── repositories/            SQL parametrizado (Repository)
├── models/                  Cuenta y PerfilExterno con campos privados
├── views/                   páginas HTML del enlace y del resultado OAuth
└── utils/                   errores, validaciones, seguridad, logger
```
