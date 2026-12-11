import type { ErrorHttp } from '../models/solicitud.model.js';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

// Genera un hash de la contraseña con una sal aleatoria.
export function protegerContrasena(contrasena: string): string {
    const sal = randomBytes(16).toString('hex');
    const hash = scryptSync(contrasena, sal, 64).toString('hex');
    return `${sal}:${hash}`;
}

// Compara la contraseña ingresada con el hash guardado.
export function verificarContrasena(contrasena: string, guardada: string): boolean {
    const [sal, hash] = guardada.split(':');
    const calculada = scryptSync(contrasena, sal, 64);
    const original = Buffer.from(hash, 'hex');
    return original.length === calculada.length && timingSafeEqual(original, calculada);
}

// Genera el hash para guardar tokens y códigos sin su valor original.
export function resumirToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

// Detiene la solicitud con un error HTTP si la condición no se cumple.
export function validar(condicion: unknown, mensaje: string, estado = 400): asserts condicion {
    if (!condicion) {
        const error: ErrorHttp = new Error(mensaje);
        error.status = estado;
        throw error;
    }
}

// Exige una contraseña de 8 a 128 caracteres con letra y número.
export function validarContrasena(contrasena: unknown): asserts contrasena is string {
    validar(typeof contrasena === 'string' && contrasena.length >= 8 && contrasena.length <= 128 &&
        /[a-záéíóúñ]/i.test(contrasena) && /\d/.test(contrasena),
        'Usa una contraseña de 8 a 128 caracteres, con una letra y un número.');
}

// Comprueba el formato, el contenido y el tamaño de la imagen.
export function validarFoto(foto: unknown): string | null {
    if (foto === null || foto === undefined) return null;
    validar(typeof foto === 'string', 'Selecciona una foto JPG o PNG.');
    const coincidencia = foto.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/);
    validar(coincidencia, 'Selecciona una foto JPG o PNG.');
    const bytes = Buffer.from(coincidencia[2], 'base64');
    validar(bytes.length <= 5 * 1024 * 1024, 'La foto debe pesar como máximo 5 MB.');
    const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    validar((coincidencia[1] === 'png' && png) || (coincidencia[1] === 'jpeg' && jpg), 'El archivo no es una imagen JPG o PNG válida.');
    return foto;
}
