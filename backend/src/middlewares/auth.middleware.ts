import type { Request, Response, NextFunction } from 'express';
import { obtenerSesion } from '../repos/auth.repo.js';
import { resumirToken } from '../services/seguridad.service.js';
// Exige un token vigente de una cuenta activa.
export async function verificarSesion(req: Request, res: Response, next: NextFunction) {
    const token = req.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
    const usuario = token ? await obtenerSesion(resumirToken(token)) : null;
    if (!usuario || !token) {
        return res.status(401).json({ mensaje: 'Se requiere una sesión válida' });
    }
    req.usuario = usuario;
    req.token = token;
    next();
}
// Restringe la operación a la cuenta administradora.
export function verificarAdmin(req: Request, res: Response, next: NextFunction) {
    if (req.usuario.rol !== 'admin') {
        return res.status(403).json({ mensaje: 'Esta acción requiere una cuenta administradora.' });
    }
    next();
}
const intentos = new Map<string, {
    total: number;
    hasta: number;
}>();
// Limita los intentos por IP y ruta durante quince minutos.
export function limitarIntentos(req: Request, res: Response, next: NextFunction) {
    const ahora = Date.now();
    for (const [ip, intento] of intentos) {
        if (intento.hasta <= ahora)
            intentos.delete(ip);
    }
    const clave = req.ip + ':' + req.path;
    const registro = intentos.get(clave) || { total: 0, hasta: ahora + 15 * 60 * 1000 };
    registro.total++;
    intentos.set(clave, registro);
    if (registro.total > 30) {
        res.set('Retry-After', String(Math.ceil((registro.hasta - ahora) / 1000)));
        return res.status(429).json({ mensaje: 'Demasiados intentos. Vuelve a intentarlo en unos minutos.' });
    }
    next();
}
