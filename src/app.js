'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const registroPeticiones = require('./middleware/registroPeticiones');
const rutas = require('./routes');
const saludController = require('./controllers/saludController');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/errores');

const app = express();

app.disable('x-powered-by');
// Render y Vercel atienden detrás de un proxy: así req.ip y req.protocol son los reales
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.corsOrigins.includes('*') ? '*' : env.corsOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use(registroPeticiones);

// Confirma que el servicio está activo (lo usan Render, Vercel y la revisión en clase)
app.get('/', saludController.estado);
app.get('/salud', saludController.salud);

app.use('/api', rutas);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
