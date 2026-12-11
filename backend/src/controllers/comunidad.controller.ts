import type { Request, Response } from 'express';
import type { DatosEntrada } from '../models/solicitud.model.js';
import * as servicio from '../services/comunidad.service.js';
// Atiende las consultas y cambios de perfiles, carreras y cuentas.
export async function listarCarreras(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.obtenerCarreras());
}
export async function listarUsuarios(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.listarUsuarios(req.query.buscar ?? '', req.usuario.rol === 'admin'));
}
export async function verPerfil(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.verPerfil(req.usuario.id));
}
export async function actualizarPerfil(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.actualizarPerfil(req.usuario, req.body ?? {}));
}
export async function actualizarFoto(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.actualizarFoto(req.usuario.id, req.body ?? {}));
}
export async function verEstadisticas(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.obtenerEstadisticas());
}
export async function suspenderCuenta(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    res.json(await servicio.suspenderCuenta(req.params.id, req.usuario, req.body ?? {}));
}
export async function eliminarCuenta(req: Request<{
    id: string;
}, unknown, DatosEntrada>, res: Response) {
    await servicio.eliminarCuenta(req.params.id, req.usuario);
    res.status(204).end();
}
