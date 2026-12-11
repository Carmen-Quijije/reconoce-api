import type { Usuario } from './usuario.model.js';

export type DatosEntrada = Record<string, unknown>;

export interface ErrorHttp extends Error {
    status?: number;
    type?: string;
}

export interface RespuestaMensaje {
    mensaje: string;
    enlaceLocal?: string;
}

declare global {
    namespace Express {
        interface Request {
            usuario: Usuario;
            token: string;
        }
    }
}
