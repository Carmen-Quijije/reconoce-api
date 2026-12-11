import type { UsuarioPublico } from './usuario.model.js';

export interface Reconocimiento {
    id: number;
    autorId: number;
    destinatarioId: number;
    mensaje: string;
    cualidad: string;
    creadoEn: string;
    editadoEn: string | null;
}

export type NuevoReconocimiento = Pick<Reconocimiento, 'destinatarioId' | 'mensaje' | 'cualidad'>;
export type TipoReaccion = 'me-gusta' | 'estrella' | 'valoracion';

export interface Reaccion {
    usuarioId: number;
    tipo: TipoReaccion;
    valor: number;
}

export interface ReconocimientoPublicado extends Reconocimiento {
    autor: UsuarioPublico;
    destinatario: UsuarioPublico;
    meGusta: number;
    meGustaActivo: boolean;
    estrellas: number;
    estrellaActiva: boolean;
    valoracion: number | null;
    valoraciones: number;
    miValoracion: number;
}
