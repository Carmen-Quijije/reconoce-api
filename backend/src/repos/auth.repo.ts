import type { Usuario } from '../models/usuario.model.js';
import db from '../config/db.js';
// Limpia sesiones vencidas y guarda la nueva sesión.
export async function crearSesion(token: string, usuarioId: number, expiraEn: number): Promise<void> {
    await db.prepare('DELETE FROM sesion WHERE expiraEn <= ?').run(Date.now());
    await db.prepare('INSERT INTO sesion (token, usuarioId, expiraEn) VALUES (?, ?, ?)').run(token, usuarioId, expiraEn);
}
// Busca el usuario de una sesión vigente y no suspendida.
export async function obtenerSesion(token: string): Promise<Usuario | undefined> {
    return await db.prepare(`SELECT u.* FROM sesion s JOIN usuario u ON u.id = s.usuarioId
        WHERE s.token = ? AND s.expiraEn > ? AND u.suspendida = 0`).get(token, Date.now()) as unknown as Usuario | undefined;
}
// Elimina la sesión asociada al token.
export async function cerrarSesion(token: string): Promise<void> {
    await db.prepare('DELETE FROM sesion WHERE token = ?').run(token);
}
// Guarda un enlace de recuperación válido por veinte minutos.
export async function crearRecuperacion(token: string, usuarioId: number): Promise<void> {
    await db.prepare(`INSERT INTO recuperacion (token, usuarioId, expiraEn) VALUES (?, ?, ?)
        ON CONFLICT(usuarioId) DO UPDATE SET token = excluded.token, expiraEn = excluded.expiraEn`)
        .run(token, usuarioId, Date.now() + 20 * 60 * 1000);
}
// Cambia la contraseña y revoca enlaces y sesiones en una transacción.
export async function restablecer(token: string, contrasena: string): Promise<boolean> {
    return db.transaccion(async () => {
        const registro = await db.prepare(`DELETE FROM recuperacion WHERE token = ? AND expiraEn > ?
            AND usuarioId IN (SELECT id FROM usuario WHERE suspendida = 0) RETURNING usuarioId`).get(token, Date.now());
        if (!registro) return false;
        await db.prepare('UPDATE usuario SET contrasena = ? WHERE id = ?').run(contrasena, registro.usuarioId);
        await db.prepare('DELETE FROM sesion WHERE usuarioId = ?').run(registro.usuarioId);
        return true;
    });
}
