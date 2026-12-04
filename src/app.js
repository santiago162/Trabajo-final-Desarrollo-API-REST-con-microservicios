'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const registroPeticiones = require('./middleware/registroPeticiones');
const saludController = require('./controllers/saludController');
const rutas = require('./routes');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/errores');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet());
// Content-Disposition se expone para que un cliente web pueda leer el nombre del archivo
app.use(cors({ origin: env.corsOrigins.includes('*') ? '*' : env.corsOrigins, exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '10kb' }));
app.use(registroPeticiones);

// Confirma que el servicio está activo
app.get('/', saludController.estado);
app.get('/salud', saludController.salud);

app.use('/api', rutas);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
