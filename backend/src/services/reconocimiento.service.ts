import type { Usuario } from '../models/usuario.model.js';
import type { DatosEntrada } from '../models/solicitud.model.js';
import type { Reconocimiento, ReconocimientoPublicado, TipoReaccion } from '../models/reconocimiento.model.js';
import * as reconocimientoRepo from '../repos/reconocimiento.repo.js';
import * as usuarioRepo from '../repos/usuario.repo.js';
import { resumenUsuario } from '../repos/datos.repo.js';
import { validar } from './seguridad.service.js';
export const cualidades = ['Amabilidad', 'Compañerismo', 'Generosidad', 'Compromiso'];
// Agrega autor, destinatario, contadores y reacciones del usuario.
async function presentar(reconocimiento: Reconocimiento, usuarioId: number): Promise<ReconocimientoPublicado> {
    const reacciones = await reconocimientoRepo.obtenerReacciones(reconocimiento.id);
    const votos = reacciones.filter(item => item.tipo === 'valoracion');
    return {
        ...reconocimiento,
        autor: resumenUsuario((await usuarioRepo.obtenerPorId(reconocimiento.autorId))!),
        destinatario: resumenUsuario((await usuarioRepo.obtenerPorId(reconocimiento.destinatarioId))!),
        meGusta: reacciones.filter(item => item.tipo === 'me-gusta').length,
        meGustaActivo: reacciones.some(item => item.tipo === 'me-gusta' && item.usuarioId === usuarioId),
        estrellas: reacciones.filter(item => item.tipo === 'estrella').length,
        estrellaActiva: reacciones.some(item => item.tipo === 'estrella' && item.usuarioId === usuarioId),
        valoracion: votos.length ? votos.reduce((total, item) => total + item.valor, 0) / votos.length : null,
        valoraciones: votos.length,
        miValoracion: votos.find(item => item.usuarioId === usuarioId)?.valor || 0
    };
}
// Filtra el muro por búsqueda, carrera o reconocimientos personales.
export async function listar(usuario: Usuario, vista: unknown, buscar: unknown = ''): Promise<ReconocimientoPublicado[]> {
    validar(typeof vista === 'string' && ['todos', 'carrera', 'recibidos', 'enviados'].includes(vista), 'Vista no válida.');
    validar(typeof buscar === 'string' && buscar.length <= 100, 'La búsqueda debe tener hasta 100 caracteres.');
    const consulta = buscar.trim().toLowerCase();
    const resultado: ReconocimientoPublicado[] = [];
    for (const item of await reconocimientoRepo.obtenerTodos()) {
        const autor = (await usuarioRepo.obtenerPorId(item.autorId))!;
        const destinatario = (await usuarioRepo.obtenerPorId(item.destinatarioId))!;
        if (vista === 'enviados' && item.autorId !== usuario.id) continue;
        if (vista === 'recibidos' && item.destinatarioId !== usuario.id) continue;
        if (vista === 'carrera' && destinatario.carreraId !== usuario.carreraId) continue;
        if (consulta && ![autor.nombre, autor.usuario, destinatario.nombre, destinatario.usuario]
            .some(texto => texto.toLowerCase().includes(consulta))) continue;
        resultado.push(await presentar(item, usuario.id));
    }
    return resultado;
}
// Comprueba la longitud del mensaje y la cualidad seleccionada.
function validarMensaje(mensaje: unknown, cualidad: unknown): asserts mensaje is string {
    validar(typeof mensaje === 'string' && mensaje.trim().length >= 1 && mensaje.trim().length <= 500, 'Escribe un reconocimiento de 1 a 500 caracteres.');
    validar(typeof cualidad === 'string' && cualidades.includes(cualidad), 'Selecciona una cualidad válida.');
}
// Valida el identificador y comprueba que exista el reconocimiento.
async function obtener(id: string): Promise<Reconocimiento> {
    validar(/^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0, 'Indica un ID válido.');
    const reconocimiento = await reconocimientoRepo.obtenerPorId(Number(id));
    validar(reconocimiento, 'No encontramos ese reconocimiento.', 404);
    return reconocimiento;
}
// Valida el destinatario y publica el reconocimiento.
export async function crear(autorId: number, datos: DatosEntrada): Promise<ReconocimientoPublicado> {
    const { destinatarioId, mensaje, cualidad = 'Amabilidad' } = datos;
    validar(typeof destinatarioId === 'number' && Number.isSafeInteger(destinatarioId) && destinatarioId > 0 && destinatarioId !== autorId, 'Selecciona a otra persona para reconocer.');
    validarMensaje(mensaje, cualidad);
    const destinatario = await usuarioRepo.obtenerPorId(destinatarioId);
    validar(destinatario && !destinatario.suspendida, 'No encontramos a esa persona o su cuenta no está activa.', 404);
    return await presentar(await reconocimientoRepo.crear(autorId, { destinatarioId, mensaje: mensaje.trim(), cualidad: String(cualidad) }), autorId);
}
// Permite al autor editar el mensaje y la cualidad.
export async function actualizar(id: string, usuarioId: number, datos: DatosEntrada): Promise<ReconocimientoPublicado> {
    const reconocimiento = await obtener(id);
    validar(reconocimiento.autorId === usuarioId, 'Solo puedes editar tus propios reconocimientos.', 403);
    const mensaje = datos.mensaje ?? reconocimiento.mensaje;
    const cualidad = datos.cualidad ?? reconocimiento.cualidad;
    validarMensaje(mensaje, cualidad);
    return await presentar(await reconocimientoRepo.actualizar(reconocimiento.id, mensaje.trim(), String(cualidad)), usuarioId);
}
// Permite al autor eliminar su reconocimiento.
export async function eliminar(id: string, usuarioId: number): Promise<void> {
    const reconocimiento = await obtener(id);
    validar(reconocimiento.autorId === usuarioId, 'Solo puedes eliminar tus propios reconocimientos.', 403);
    await reconocimientoRepo.eliminar(reconocimiento.id);
}
// Valida y guarda un Me gusta, una estrella o una valoración.
export async function actualizarReaccion(id: string, usuarioId: number, tipo: TipoReaccion, datos: DatosEntrada): Promise<ReconocimientoPublicado> {
    const reconocimiento = await obtener(id);
    if (tipo === 'estrella' || tipo === 'valoracion') {
        validar(reconocimiento.autorId !== usuarioId, 'Solo puedes sumarte o valorar reconocimientos de otras personas.', 403);
    }
    let valor: number;
    if (tipo === 'valoracion') {
        validar(typeof datos.valor === 'number' && Number.isInteger(datos.valor) && datos.valor >= 0 && datos.valor <= 5, 'Indica una valoración de 1 a 5, o 0 para retirarla.');
        valor = datos.valor;
    }
    else {
        validar(typeof datos.activa === 'boolean', 'Indica el estado de la reacción.');
        valor = Number(datos.activa);
    }
    await reconocimientoRepo.actualizarReaccion(reconocimiento.id, usuarioId, tipo, valor);
    return await presentar(reconocimiento, usuarioId);
}
