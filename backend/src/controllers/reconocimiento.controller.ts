import type { Request, Response } from 'express';
import type { DatosEntrada } from '../models/solicitud.model.js';
import * as servicio from '../services/reconocimiento.service.js';

// Atiende la publicación, edición y reacciones de los reconocimientos.
export function listar(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.listar(req.usuario, req.query.vista ?? 'todos', req.query.buscar ?? ''));
}

export function crear(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.status(201).json(servicio.crear(req.usuario.id, req.body ?? {}));
}

export function actualizar(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.actualizar(req.params.id, req.usuario.id, req.body ?? {}));
}

export function eliminar(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    servicio.eliminar(req.params.id, req.usuario.id);
    res.status(204).end();
}

export function actualizarEstrella(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.actualizarReaccion(req.params.id, req.usuario.id, 'estrella', req.body ?? {}));
}

export function actualizarMeGusta(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.actualizarReaccion(req.params.id, req.usuario.id, 'me-gusta', req.body ?? {}));
}

export function actualizarValoracion(req: Request<{ id: string }, unknown, DatosEntrada>, res: Response) {
    res.json(servicio.actualizarReaccion(req.params.id, req.usuario.id, 'valoracion', req.body ?? {}));
}
