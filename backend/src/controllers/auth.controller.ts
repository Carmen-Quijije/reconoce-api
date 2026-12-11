import type { Request, Response } from 'express';
import type { DatosEntrada } from '../models/solicitud.model.js';
import * as servicio from '../services/auth.service.js';

// Recibe las solicitudes de acceso y registro y devuelve la respuesta del servicio.
export async function enviarCodigoRegistro(req: Request, res: Response) {
    res.json(await servicio.enviarCodigoRegistro(req.body ?? {}));
}

export function registrar(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.status(201).json(servicio.registrar(req.body ?? {}));
}

export function iniciarSesion(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.iniciarSesion(req.body ?? {}));
}

export function cerrarSesion(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    servicio.cerrarSesion(req.token);
    res.status(204).end();
}

export async function recuperarContrasena(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.recuperarContrasena(req.body ?? {}));
}

export function restablecerContrasena(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.restablecerContrasena(req.body ?? {}));
}
