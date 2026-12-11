import type { Usuario, UsuarioPublico, Perfil } from '../models/usuario.model.js';
import type { DatosEntrada } from '../models/solicitud.model.js';
import * as usuarioRepo from '../repos/usuario.repo.js';
import { obtenerCarreras, obtenerEstadisticas, resumenUsuario } from '../repos/datos.repo.js';
import { validarDatos } from './auth.service.js';
import { validar, validarFoto } from './seguridad.service.js';
export { obtenerCarreras, obtenerEstadisticas };
// Busca personas y oculta cuentas suspendidas a usuarios comunes.
export async function listarUsuarios(consulta: unknown, administrador: boolean): Promise<UsuarioPublico[]> {
    validar(typeof consulta === 'string' && consulta.length <= 100, 'El parámetro buscar debe ser texto de hasta 100 caracteres.');
    return (await usuarioRepo.buscar(consulta.trim().toLowerCase())).filter(persona => administrador || !persona.suspendida).map(resumenUsuario);
}
// Devuelve los datos del perfil y sus contadores de reconocimientos.
export async function verPerfil(id: number): Promise<Perfil> {
    const persona = await usuarioRepo.obtenerPerfil(id);
    validar(persona, 'No encontramos ese perfil.', 404);
    return { ...resumenUsuario(persona), correo: persona.correo, carrera: persona.carrera, recibidos: persona.recibidos, enviados: persona.enviados };
}
// Actualiza el perfil sin permitir cambiar el correo verificado.
export async function actualizarPerfil(persona: Usuario, datos: DatosEntrada): Promise<Perfil> {
    validar(datos.correo === undefined || datos.correo === persona.correo, 'El correo institucional verificado no puede modificarse desde el perfil.');
    const actualizada = await validarDatos({ ...persona, ...datos }, persona.id);
    const fotoUrl = Object.hasOwn(datos, 'fotoUrl') ? validarFoto(datos.fotoUrl) : persona.fotoUrl;
    await usuarioRepo.actualizar(persona.id, actualizada);
    await usuarioRepo.actualizarFoto(persona.id, fotoUrl);
    return await verPerfil(persona.id);
}
// Valida y guarda la foto, o la retira si se recibe null.
export async function actualizarFoto(id: number, datos: DatosEntrada): Promise<Perfil> {
    validar(Object.hasOwn(datos, 'fotoUrl'), 'Selecciona una foto o indica null para retirarla.');
    await usuarioRepo.actualizarFoto(id, validarFoto(datos.fotoUrl));
    return await verPerfil(id);
}
// Valida la cuenta que se administrará y protege al administrador.
async function obtenerCuenta(id: string, administrador: Usuario): Promise<Usuario> {
    validar(/^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0, 'El ID de usuario no es válido.');
    const persona = await usuarioRepo.obtenerPorId(Number(id));
    validar(persona, 'No encontramos esa cuenta.', 404);
    validar(persona.id !== administrador.id && persona.rol !== 'admin', 'La cuenta administradora no puede suspenderse ni eliminarse.', 403);
    return persona;
}
// Suspende o reactiva la cuenta seleccionada.
export async function suspenderCuenta(id: string, administrador: Usuario, datos: DatosEntrada): Promise<UsuarioPublico> {
    const persona = await obtenerCuenta(id, administrador);
    validar(typeof datos.suspendida === 'boolean', 'Indica el estado de suspensión.');
    return resumenUsuario(await usuarioRepo.suspender(persona.id, datos.suspendida));
}
// Valida los permisos y elimina la cuenta seleccionada.
export async function eliminarCuenta(id: string, administrador: Usuario): Promise<void> {
    const persona = await obtenerCuenta(id, administrador);
    await usuarioRepo.eliminar(persona.id);
}
