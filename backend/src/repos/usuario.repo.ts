import type { Usuario, NuevoUsuario, DatosUsuario, PerfilGuardado } from '../models/usuario.model.js';
import db from '../config/db.js';
// Consulta una cuenta por su identificador.
export async function obtenerPorId(id: number): Promise<Usuario | undefined> {
    return await db.prepare('SELECT * FROM usuario WHERE id = ?').get(id) as unknown as Usuario | undefined;
}
// Busca la cuenta por nombre de usuario o correo institucional.
export async function obtenerPorCuenta(cuenta: string): Promise<Usuario | undefined> {
    return await db.prepare('SELECT * FROM usuario WHERE usuario = ? OR correo = ?').get(cuenta, cuenta) as unknown as Usuario | undefined;
}
// Filtra las personas por nombre o usuario.
export async function buscar(consulta: string): Promise<Usuario[]> {
    const personas = await db.prepare('SELECT * FROM usuario ORDER BY nombre').all() as unknown as Usuario[];
    return personas.filter(persona => persona.nombre.toLowerCase().includes(consulta) || persona.usuario.includes(consulta));
}
// Detecta un usuario o correo ocupado por otra cuenta.
export async function duplicado(usuario: string, correo: string, id = 0) {
    return await db.prepare('SELECT id FROM usuario WHERE (usuario = ? OR correo = ?) AND id <> ?').get(usuario, correo, id);
}
// Inserta el usuario en la base de datos y devuelve su registro.
export async function crear(persona: NuevoUsuario): Promise<Usuario> {
    const { nombre, usuario, correo, carreraId, fotoUrl, contrasena } = persona;
    const resultado = await db.prepare(`INSERT INTO usuario (nombre, usuario, correo, carreraId, fotoUrl, contrasena, creadoEn)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).run(nombre, usuario, correo, carreraId, fotoUrl, contrasena, new Date().toISOString());
    return (await obtenerPorId(Number(resultado.lastInsertRowid)))!;
}
// Guarda los datos personales del usuario.
export async function actualizar(id: number, persona: DatosUsuario): Promise<Usuario> {
    const { nombre, usuario, correo, carreraId } = persona;
    await db.prepare('UPDATE usuario SET nombre = ?, usuario = ?, correo = ?, carreraId = ? WHERE id = ?')
        .run(nombre, usuario, correo, carreraId, id);
    return (await obtenerPorId(id))!;
}
// Guarda o retira la foto de perfil.
export async function actualizarFoto(id: number, fotoUrl: string | null): Promise<Usuario> {
    await db.prepare('UPDATE usuario SET fotoUrl = ? WHERE id = ?').run(fotoUrl, id);
    return (await obtenerPorId(id))!;
}
// Cambia la suspensión y revoca las sesiones cuando corresponde.
export async function suspender(id: number, suspendida: boolean): Promise<Usuario> {
    await db.prepare('UPDATE usuario SET suspendida = ? WHERE id = ?').run(Number(suspendida), id);
    if (suspendida)
        await db.prepare('DELETE FROM sesion WHERE usuarioId = ?').run(id);
    return (await obtenerPorId(id))!;
}
// Elimina la cuenta y sus datos relacionados mediante las claves foráneas.
export async function eliminar(id: number): Promise<void> {
    await db.prepare('DELETE FROM usuario WHERE id = ?').run(id);
}
// Consulta el perfil con su carrera y los reconocimientos recibidos y enviados.
export async function obtenerPerfil(id: number): Promise<PerfilGuardado | undefined> {
    return await db.prepare(`SELECT u.*, c.nombre AS carrera,
        (SELECT COUNT(*) FROM reconocimiento WHERE destinatarioId = u.id) AS recibidos,
        (SELECT COUNT(*) FROM reconocimiento WHERE autorId = u.id) AS enviados
        FROM usuario u JOIN carrera c ON c.id = u.carreraId WHERE u.id = ?`).get(id) as unknown as PerfilGuardado | undefined;
}
