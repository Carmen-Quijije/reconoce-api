import type { Request, Response } from 'express';
import type { DatosEntrada } from '../models/solicitud.model.js';
import * as servicio from '../services/reconocimiento.service.js';
// Atiende la publicación, edición y reacciones de los reconocimientos.
export async function listar(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.listar(req.usuario, req.query.vista ?? 'todos', req.query.buscar ?? ''));
}
export async function crear(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.status(201).json(await servicio.crear(req.usuario.id, req.body ?? {}));
}
export async function actualizar(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.actualizar(req.params.id, req.usuario.id, req.body ?? {}));
}
export async function eliminar(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    await servicio.eliminar(req.params.id, req.usuario.id);
    res.status(204).end();
}
export async function actualizarEstrella(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.actualizarReaccion(req.params.id, req.usuario.id, 'estrella', req.body ?? {}));
}
export async function actualizarMeGusta(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.actualizarReaccion(req.params.id, req.usuario.id, 'me-gusta', req.body ?? {}));
}
export async function actualizarValoracion(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.actualizarReaccion(req.params.id, req.usuario.id, 'valoracion', req.body ?? {}));
}
