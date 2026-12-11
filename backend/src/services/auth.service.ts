import type { DatosUsuario, UsuarioPublico, Sesion } from '../models/usuario.model.js';
import type { DatosEntrada, RespuestaMensaje } from '../models/solicitud.model.js';
import { randomBytes, randomInt } from 'node:crypto';
import db from '../config/db.js';
import { enviarCorreo, correoConfigurado } from './correo.service.js';
import * as usuarioRepo from '../repos/usuario.repo.js';
import * as authRepo from '../repos/auth.repo.js';
import { obtenerCarreras, resumenUsuario } from '../repos/datos.repo.js';
import { protegerContrasena, verificarContrasena, resumirToken, validar, validarContrasena, validarFoto } from './seguridad.service.js';
// Valida los datos personales, el dominio institucional y los duplicados.
export async function validarDatos(datos: DatosEntrada, id = 0): Promise<DatosUsuario> {
    const { nombre, usuario, correo, carreraId } = datos;
    validar(typeof nombre === 'string' && nombre.trim().length >= 2 && nombre.trim().length <= 100, 'Ingresa tu nombre completo (de 2 a 100 caracteres).');
    validar(typeof usuario === 'string' && /^[a-z0-9._-]{8,20}$/i.test(usuario.trim()), 'El usuario debe tener de 8 a 20 caracteres: letras, números, punto, guion o guion bajo.');
    validar(typeof correo === 'string' && correo.length <= 254 && /^[^\s@]+@tecnologicoliceocristiano\.edu\.ec$/i.test(correo.trim()), 'Usa tu correo @tecnologicoliceocristiano.edu.ec.');
    validar(typeof carreraId === 'number' && (await obtenerCarreras()).some(carrera => carrera.id === carreraId), 'Selecciona una carrera válida.');
    const persona = { nombre: nombre.trim(), usuario: usuario.trim().toLowerCase(), correo: correo.trim().toLowerCase(), carreraId };
    validar(!await usuarioRepo.duplicado(persona.usuario, persona.correo, id), 'El usuario o correo ya está registrado.', 409);
    return persona;
}
// Comprueba el código y crea la cuenta con la contraseña protegida.
export async function registrar(datos: DatosEntrada): Promise<UsuarioPublico> {
    const persona = await validarDatos(datos);
    validar(datos.aceptaTerminos === true, 'Acepta las normas de convivencia y la política de privacidad.');
    validarContrasena(datos.contrasena);
    const fotoUrl = validarFoto(datos.fotoUrl);
    const verificacion = await db.prepare(`UPDATE verificacion_registro SET intentos = intentos + 1
        WHERE correo = ? AND expiraEn > ? AND intentos < 5 RETURNING codigoHash`).get(persona.correo, Date.now());
    validar(verificacion, 'Solicita un código vigente para verificar tu correo institucional.');
    validar(typeof datos.codigo === 'string' && /^\d{6}$/.test(datos.codigo) && resumirToken(datos.codigo) === verificacion.codigoHash, 'El código no es correcto. Revisa tu correo institucional.');
    const contrasena = protegerContrasena(datos.contrasena);
    return db.transaccion(async () => {
        const consumida = await db.prepare(`DELETE FROM verificacion_registro
            WHERE correo = ? AND codigoHash = ? AND expiraEn > ? AND intentos <= 5`)
            .run(persona.correo, verificacion.codigoHash, Date.now());
        validar(consumida.changes === 1, 'El código ya fue utilizado o venció. Solicita uno nuevo.');
        return resumenUsuario(await usuarioRepo.crear({ ...persona, contrasena, fotoUrl }));
    });
}
// Envía un código institucional y guarda su hash por diez minutos.
export async function enviarCodigoRegistro(datos: DatosEntrada) {
    validar(typeof datos.correo === 'string' && datos.correo.length <= 254 && /^[^\s@]+@tecnologicoliceocristiano\.edu\.ec$/i.test(datos.correo.trim()), 'Usa tu correo @tecnologicoliceocristiano.edu.ec.');
    const correo = datos.correo.trim().toLowerCase();
    validar(!await usuarioRepo.obtenerPorCuenta(correo), 'Este correo ya está registrado.', 409);
    const anterior = await db.prepare('SELECT enviadoEn FROM verificacion_registro WHERE correo = ?').get(correo);
    validar(!anterior || Date.now() - Number(anterior.enviadoEn) >= 60000, 'Espera un minuto antes de solicitar otro código.', 429);
    const local = process.env.REGISTRO_LOCAL === 'true' && process.env.NODE_ENV !== 'production';
    validar(correoConfigurado() || local, 'El envío de correo institucional todavía no está configurado.', 503);
    const codigo = String(randomInt(100000, 1000000));
    if (!local) {
        await enviarCorreo(correo, 'Verifica tu correo institucional · Reconoce', `Tu código de registro es: ${codigo}\nVence en 10 minutos. No compartas este código. Si no lo solicitaste, ignora este mensaje.`);
    }
    await db.prepare(`INSERT INTO verificacion_registro (correo, codigoHash, expiraEn, enviadoEn) VALUES (?, ?, ?, ?)
        ON CONFLICT(correo) DO UPDATE SET codigoHash = excluded.codigoHash, expiraEn = excluded.expiraEn, enviadoEn = excluded.enviadoEn, intentos = 0`)
        .run(correo, resumirToken(codigo), Date.now() + 600000, Date.now());
    return { mensaje: 'Enviamos un código a tu correo institucional. Vence en 10 minutos.', ...(local ? { codigoLocal: codigo } : {}) };
}
// Comprueba las credenciales y crea una sesión con vencimiento.
export async function iniciarSesion(datos: DatosEntrada): Promise<Sesion> {
    const { identificador, contrasena, recordarme } = datos;
    validar(typeof identificador === 'string' && identificador.trim() && identificador.length <= 254 &&
        typeof contrasena === 'string' && contrasena.length > 0 && contrasena.length <= 128, 'Ingresa el usuario o correo y la contraseña.');
    const persona = await usuarioRepo.obtenerPorCuenta(identificador.trim().toLowerCase());
    validar(persona && verificarContrasena(contrasena, persona.contrasena), 'Revisa tu usuario o correo y tu contraseña.', 401);
    validar(!persona.suspendida, 'Tu cuenta está suspendida. Comunícate con la administración.', 403);
    const token = randomBytes(32).toString('hex');
    const expiraEn = Date.now() + (recordarme === true ? 30 : 0.5) * 24 * 60 * 60 * 1000;
    await authRepo.crearSesion(resumirToken(token), persona.id, expiraEn);
    return { token, expiraEn, usuario: resumenUsuario(persona) };
}
// Invalida el token de la sesión actual.
export async function cerrarSesion(token: string): Promise<void> {
    await authRepo.cerrarSesion(resumirToken(token));
}
// Envía un enlace temporal para recuperar la contraseña.
export async function recuperarContrasena(datos: DatosEntrada): Promise<RespuestaMensaje> {
    validar(typeof datos.correo === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim()), 'Ingresa un correo válido.');
    const respuesta = { mensaje: 'Si el correo corresponde a una cuenta activa, recibirás un enlace para recuperar tu contraseña.' };
    const modoLocal = process.env.RECUPERACION_LOCAL === 'true' && process.env.NODE_ENV !== 'production';
    validar(correoConfigurado() || modoLocal, 'El envío de correo todavía no está configurado. Comunícate con la administración.', 503);
    const persona = await usuarioRepo.obtenerPorCuenta(datos.correo.trim().toLowerCase());
    if (!persona || persona.suspendida)
        return respuesta;
    const token = randomBytes(32).toString('hex');
    const enlace = new URL('/recuperar-contrasena', process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:4000');
    enlace.searchParams.set('token', token);
    await authRepo.crearRecuperacion(resumirToken(token), persona.id);
    if (modoLocal)
        return { ...respuesta, enlaceLocal: enlace.toString() };
    await enviarCorreo(persona.correo, 'Recupera tu contraseña · Reconoce ISTLC', `Abre este enlace para crear una contraseña nueva: ${enlace}\n\nEl enlace vence en 20 minutos y solo se puede usar una vez. Si no lo solicitaste, ignora este correo.`);
    return respuesta;
}
// Valida el enlace y actualiza la contraseña de la cuenta.
export async function restablecerContrasena(datos: DatosEntrada): Promise<RespuestaMensaje> {
    validar(typeof datos.token === 'string' && /^[a-f0-9]{64}$/.test(datos.token), 'El enlace no es válido o ya venció.');
    validarContrasena(datos.contrasena);
    validar(datos.contrasena === datos.confirmacion, 'Las contraseñas no coinciden.');
    validar(await authRepo.restablecer(resumirToken(datos.token), protegerContrasena(datos.contrasena)), 'El enlace no es válido o ya venció. Solicita uno nuevo.');
    return { mensaje: 'Tu contraseña fue actualizada. Ya puedes iniciar sesión.' };
}
