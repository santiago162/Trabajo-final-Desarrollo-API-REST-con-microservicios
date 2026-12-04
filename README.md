# srv-gestion

Microservicio de gestión de personal: personas (`USUARIO`), teléfonos, redes sociales y perfiles sociales sobre el esquema `personal_management` de PostgreSQL (Supabase). Todas las rutas de `/api` exigen el JWT emitido por `srv-autenticacion`, sin importar si la persona entró con correo, Google o Facebook.

La documentación completa del proyecto está en el README de la rama `main`.

## Ejecución local

```bash
cp .env.example .env    # complete las variables (JWT_SECRET igual al de srv-autenticacion)
npm install
npm run dev             # o npm start
```

Requiere Node.js 20.12 o superior y el esquema creado con `parametrization/02_personal_management.sql` (rama `main`).

## Endpoints (todos con `Authorization: Bearer <token>`)

| Recurso | Endpoints |
|---|---|
| Personas | `GET /api/usuarios` (activas, con teléfonos y perfiles) · `GET /api/usuarios/:id` · `POST /api/usuarios` · `PUT /api/usuarios/:id` · `DELETE /api/usuarios/:id` (borrado lógico) |
| Teléfonos | `GET /api/telefonos` · `GET /api/telefonos/usuario/:usuarioId` · `POST /api/telefonos` · `PUT /api/telefonos/:id` · `DELETE /api/telefonos/:id` |
| Redes sociales | `GET /api/redes-sociales` · `POST /api/redes-sociales` · `PUT /api/redes-sociales/:id` · `DELETE /api/redes-sociales/:id` |
| Perfiles sociales | `GET /api/perfiles-sociales` · `GET /api/perfiles-sociales/usuario/:usuarioId` · `POST /api/perfiles-sociales` · `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` · `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` |

`GET /` confirma que el servicio está activo y `GET /salud` comprueba la base de datos.

### Cuerpos de ejemplo

```json
POST /api/usuarios
{ "primerNombre": "Laura", "segundoNombre": "Marcela", "primerApellido": "Gil", "segundoApellido": "Rojas",
  "fechaNacimiento": "1998-04-23", "ciudadDomicilio": "Medellín" }

POST /api/telefonos
{ "numeroTelefono": "+573001234567", "tipoTelefono": "Celular", "usuarioId": 1, "activo": true }

POST /api/redes-sociales
{ "nombre": "TikTok", "url": "https://www.tiktok.com" }

POST /api/perfiles-sociales
{ "redSocialId": 1, "usuarioId": 1, "urlPerfil": "https://www.facebook.com/laura.gil" }
```

`PUT` acepta solo los campos que se quieren cambiar. `edad` y `estado` nunca se toman del cliente.

## Reglas de negocio

- El borrado de personas es lógico (`estado = 0`) y los listados muestran solo las activas.
- La edad se calcula en el servidor a partir de la fecha de nacimiento, que debe ser real y no futura.
- Tipos de teléfono: `Celular`, `Fijo`, `Trabajo` u `Otro`. Número de 7 a 15 dígitos, admite `+` inicial.
- Una persona no puede tener dos perfiles en la misma red social (409).
- No se puede eliminar una red social con perfiles asociados (409).
- Una referencia inexistente en el cuerpo responde 400; un recurso inexistente en la ruta, 404.
