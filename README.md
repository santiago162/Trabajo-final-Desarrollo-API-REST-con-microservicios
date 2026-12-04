# srv-reportes

Microservicio de reportes: genera y descarga un PDF con todas las personas activas, sus teléfonos y sus perfiles sociales. **No se conecta a ninguna base de datos**: pide los datos a `srv-gestion` por HTTPS (`GET /api/usuarios`) reenviando el mismo JWT de quien solicita el reporte.

La documentación completa del proyecto está en el README de la rama `main`.

## Ejecución local

```bash
cp .env.example .env    # complete las variables (JWT_SECRET igual al de srv-autenticacion)
npm install
npm run dev             # o npm start
```

Requiere Node.js 20.12 o superior y `srv-gestion` en ejecución (por defecto en `http://localhost:3000`, variable `GESTION_URL`).

## Paquete para generar el PDF

Se usa **[pdfkit](https://www.npmjs.com/package/pdfkit)** (`^0.21.0`), declarado en `dependencies` del `package.json`:

```bash
npm install pdfkit
```

Se eligió porque funciona en Node puro (sin navegador ni binarios del sistema, lo que facilita el despliegue gratuito en Render o Vercel), dibuja texto con acentos usando sus fuentes estándar, ajusta los textos largos a un ancho dado y permite volver a las páginas ya creadas para escribir "Página X de Y".

## Endpoint

| Método | Ruta | Protección | Respuesta |
|---|---|---|---|
| GET | `/api/reportes/personas` | `Authorization: Bearer <token>` | `200` con el PDF |
| GET | `/` | Pública | Confirma que el servicio está activo |
| GET | `/salud` | Pública | Comprueba además que `srv-gestion` responda |

Encabezados de la respuesta correcta:

```
Content-Type: application/pdf
Content-Disposition: attachment; filename="reporte_personas_AAAA-MM-DD.pdf"
```

Respuestas de error (siempre en JSON `{ "error": "mensaje", "detalles": [] }`, nunca un PDF a medias):

| Estado | Cuándo |
|---|---|
| 401 | Falta el token, es inválido o expiró (o `srv-gestion` lo rechaza) |
| 502 | `srv-gestion` respondió con un error 5xx o con datos inválidos |
| 503 | `srv-gestion` no responde (caído, dormido o tiempo de espera agotado) |

## Contenido del reporte

- Título, fecha y hora de generación (zona `America/Bogota`), correo de la cuenta que lo solicitó y total de personas.
- Por persona: nombre completo, fecha de nacimiento, edad y ciudad.
- Tabla de teléfonos (número, tipo, activo Sí/No) y tabla de perfiles sociales (red social y dirección), o "Sin registros".
- Si no hay personas activas, el PDF lo indica con un mensaje.
- Paginación "Página X de Y" en el pie de cada página; las tablas que cruzan de página repiten su título y encabezado, y los textos largos se ajustan sin cortarse.

## Organización

```
src/
├── clients/GestionHttpCliente.js        petición HTTPS a srv-gestion
├── decorators/clienteGestionDecoradores.js  Decorator: reintentos y medición de tiempo
├── models/PersonaReporte.js             persona tal como se muestra en el reporte
├── reports/GeneradorReporte.js          interfaz de los generadores
├── reports/ReportePersonasPdf.js        dibujo del PDF con pdfkit
├── reports/fabricaReportes.js           Factory Method: crea el generador por tipo
├── services/ReporteFacade.js            Facade: consultar → organizar → generar
├── controllers/reporteController.js     envía el archivo con sus encabezados
├── routes/                              /api/reportes (con autenticar)
├── middleware/                          JWT, registro de peticiones y errores
└── contenedor.js                        composición de dependencias
```

## Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto (por defecto 3002) |
| `NODE_ENV` | `development` o `production` |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma |
| `ZONA_HORARIA` | Zona de la fecha de generación (por defecto `America/Bogota`) |
| `JWT_SECRET` | El mismo valor que en `srv-autenticacion` |
| `GESTION_URL` | URL pública de `srv-gestion`, con `https://` en la nube |
| `GESTION_TIMEOUT_MS` | Espera máxima por intento (por defecto 70000: Render gratuito tarda cerca de un minuto en despertar) |
| `GESTION_REINTENTOS` | Reintentos ante caída de red o error 5xx (por defecto 2) |
| `GESTION_ESPERA_REINTENTO_MS` | Espera inicial entre reintentos, se duplica en cada intento (por defecto 1500) |
