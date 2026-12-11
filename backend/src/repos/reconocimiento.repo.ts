import type { Reconocimiento, NuevoReconocimiento, Reaccion, TipoReaccion } from '../models/reconocimiento.model.js';
import db from '../config/db.js';
// Consulta los reconocimientos del más reciente al más antiguo.
export async function obtenerTodos(): Promise<Reconocimiento[]> {
    return await db.prepare('SELECT * FROM reconocimiento ORDER BY creadoEn DESC, id DESC').all() as unknown as Reconocimiento[];
}
// Consulta una publicación por su identificador.
export async function obtenerPorId(id: number): Promise<Reconocimiento | undefined> {
    return await db.prepare('SELECT * FROM reconocimiento WHERE id = ?').get(id) as unknown as Reconocimiento | undefined;
}
// Guarda el reconocimiento con su autor y fecha de publicación.
export async function crear(autorId: number, datos: NuevoReconocimiento): Promise<Reconocimiento> {
    const resultado = await db.prepare(`INSERT INTO reconocimiento (autorId, destinatarioId, mensaje, cualidad, creadoEn)
        VALUES (?, ?, ?, ?, ?)`).run(autorId, datos.destinatarioId, datos.mensaje, datos.cualidad, new Date().toISOString());
    return (await obtenerPorId(Number(resultado.lastInsertRowid)))!;
}
// Guarda el mensaje, la cualidad y la fecha de edición.
export async function actualizar(id: number, mensaje: string, cualidad: string): Promise<Reconocimiento> {
    await db.prepare('UPDATE reconocimiento SET mensaje = ?, cualidad = ?, editadoEn = ? WHERE id = ?')
        .run(mensaje, cualidad, new Date().toISOString(), id);
    return (await obtenerPorId(id))!;
}
// Elimina el reconocimiento de la base de datos.
export async function eliminar(id: number): Promise<void> {
    await db.prepare('DELETE FROM reconocimiento WHERE id = ?').run(id);
}
// Consulta las reacciones de una publicación.
export async function obtenerReacciones(id: number): Promise<Reaccion[]> {
    return await db.prepare('SELECT usuarioId, tipo, valor FROM reaccion WHERE reconocimientoId = ?').all(id) as unknown as Reaccion[];
}
// Guarda una reacción por usuario y tipo, o la retira si vale cero.
export async function actualizarReaccion(id: number, usuarioId: number, tipo: TipoReaccion, valor: number): Promise<void> {
    if (valor === 0) {
        await db.prepare('DELETE FROM reaccion WHERE reconocimientoId = ? AND usuarioId = ? AND tipo = ?').run(id, usuarioId, tipo);
        return;
    }
    await db.prepare(`INSERT INTO reaccion (reconocimientoId, usuarioId, tipo, valor) VALUES (?, ?, ?, ?)
        ON CONFLICT(reconocimientoId, usuarioId, tipo) DO UPDATE SET valor = excluded.valor`)
        .run(id, usuarioId, tipo, valor);
}
