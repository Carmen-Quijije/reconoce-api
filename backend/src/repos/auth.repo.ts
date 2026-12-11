import type { Usuario } from '../models/usuario.model.js';
import db from '../config/db.js';

// Limpia sesiones vencidas y guarda la nueva sesión.
export function crearSesion(token: string, usuarioId: number, expiraEn: number): void {
    db.prepare('DELETE FROM sesion WHERE expiraEn <= ?').run(Date.now());
    db.prepare('INSERT INTO sesion (token, usuarioId, expiraEn) VALUES (?, ?, ?)').run(token, usuarioId, expiraEn);
}

// Busca el usuario de una sesión vigente y no suspendida.
export function obtenerSesion(token: string): Usuario | undefined {
    return db.prepare(`SELECT u.* FROM sesion s JOIN usuario u ON u.id = s.usuarioId
        WHERE s.token = ? AND s.expiraEn > ? AND u.suspendida = 0`).get(token, Date.now()) as unknown as Usuario | undefined;
}

// Elimina la sesión asociada al token.
export function cerrarSesion(token: string): void {
    db.prepare('DELETE FROM sesion WHERE token = ?').run(token);
}

// Guarda un enlace de recuperación válido por veinte minutos.
export function crearRecuperacion(token: string, usuarioId: number): void {
    db.prepare(`INSERT INTO recuperacion (token, usuarioId, expiraEn) VALUES (?, ?, ?)
        ON CONFLICT(usuarioId) DO UPDATE SET token = excluded.token, expiraEn = excluded.expiraEn`)
        .run(token, usuarioId, Date.now() + 20 * 60 * 1000);
}

// Cambia la contraseña y revoca enlaces y sesiones en una transacción.
export function restablecer(token: string, contrasena: string): boolean {
    db.exec('BEGIN IMMEDIATE');
    try {
        const registro = db.prepare(`SELECT r.usuarioId FROM recuperacion r JOIN usuario u ON u.id = r.usuarioId
            WHERE r.token = ? AND r.expiraEn > ? AND u.suspendida = 0`).get(token, Date.now());
        if (!registro) {
            db.exec('ROLLBACK');
            return false;
        }
        db.prepare('UPDATE usuario SET contrasena = ? WHERE id = ?').run(contrasena, registro.usuarioId);
        db.prepare('DELETE FROM recuperacion WHERE usuarioId = ?').run(registro.usuarioId);
        db.prepare('DELETE FROM sesion WHERE usuarioId = ?').run(registro.usuarioId);
        db.exec('COMMIT');
        return true;
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
}
