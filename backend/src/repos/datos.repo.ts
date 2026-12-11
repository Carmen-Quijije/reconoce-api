import type { Carrera, Usuario, UsuarioPublico, Estadisticas } from '../models/usuario.model.js';
import db from '../config/db.js';
// Consulta las carreras disponibles para registro y perfil.
export async function obtenerCarreras(): Promise<Carrera[]> {
    return await db.prepare('SELECT * FROM carrera ORDER BY id').all() as unknown as Carrera[];
}
// Devuelve los datos públicos sin correo ni contraseña.
export function resumenUsuario(persona: Usuario): UsuarioPublico {
    const { id, nombre, usuario, carreraId, rol, fotoUrl, suspendida, creadoEn } = persona;
    return { id, nombre, usuario, carreraId, rol, fotoUrl, suspendida: Boolean(suspendida), creadoEn };
}
// Cuenta los reconocimientos y las personas reconocidas durante el mes.
export async function obtenerEstadisticas(): Promise<Estadisticas> {
    const inicio = new Date();
    inicio.setUTCDate(1);
    inicio.setUTCHours(0, 0, 0, 0);
    return await db.prepare(`SELECT COUNT(*) AS reconocimientos, COUNT(DISTINCT destinatarioId) AS personas
        FROM reconocimiento WHERE creadoEn >= ?`).get(inicio.toISOString()) as unknown as Estadisticas;
}
