import type { Request, Response, NextFunction } from 'express';
import type { ErrorHttp } from './src/models/solicitud.model.js';
import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import authRouter from './src/routes/auth.route.js';
import comunidadRouter from './src/routes/comunidad.route.js';
import reconocimientoRouter from './src/routes/reconocimiento.route.js';
const app = express();
const puerto = Number(process.env.PORT || 4000);
const host = process.env.HOST || (process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1');
// Configura las cabeceras de seguridad y el formato de las solicitudes.
app.disable('x-powered-by');
if (process.env.RENDER === 'true')
    app.set('trust proxy', 1);
app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'same-origin');
    if (req.path.startsWith('/api/'))
        res.set('Cache-Control', 'no-store');
    next();
});
app.use(express.json({ limit: '8mb' }));
// Conecta las rutas de autenticación, comunidad y reconocimientos.
app.use('/api/auth', authRouter);
app.use('/api/reconocimientos', reconocimientoRouter);
app.use('/api', comunidadRouter);
app.use('/api', (req, res) => {
    res.status(404).json({ mensaje: 'Esa ruta no existe. Revisa la dirección de la solicitud.' });
});
// Sirve el frontend compilado y permite navegar por sus pantallas.
if (existsSync(resolve('dist/index.html'))) {
    app.use(express.static(resolve('dist')));
    app.get('/{*ruta}', (req, res) => {
        res.sendFile(resolve('dist/index.html'));
    });
}
app.use((req, res) => {
    res.status(404).json({ mensaje: 'Ruta no encontrada. Ejecuta npm run build para abrir las pantallas.' });
});
// Convierte los errores del servidor en respuestas JSON.
app.use((error: ErrorHttp, req: Request, res: Response, next: NextFunction) => {
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ mensaje: 'El cuerpo de la solicitud debe ser JSON válido.' });
    }
    if (error.status === 413) {
        return res.status(413).json({ mensaje: 'El archivo es demasiado grande. Usa una foto de hasta 5 MB.' });
    }
    if (error.status && error.status >= 400 && error.status < 500 || error.status === 503) {
        return res.status(error.status).json({ mensaje: error.message });
    }
    console.error(error);
    res.status(500).json({ mensaje: 'Error interno del servidor.' });
});
// Inicia el servidor con acceso público en Render y local en desarrollo.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    app.listen(puerto, host, () => {
        console.log(`Reconoce ISTLC disponible en ${process.env.RENDER_EXTERNAL_URL || `http://${host}:${puerto}`}`);
    });
}
export default app;
