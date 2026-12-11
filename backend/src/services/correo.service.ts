import nodemailer from 'nodemailer';
import { validar } from './seguridad.service.js';

// Configura la conexión SMTP con las credenciales del servidor.
export function crearTransporteCorreo() {
    const host = process.env.SMTP_HOST?.trim();
    validar(host, 'Configura SMTP_HOST en el servidor para enviar correos.', 503);
    const port = Number(process.env.SMTP_PORT || 465);
    validar(Number.isInteger(port) && port > 0 && port <= 65535, 'SMTP_PORT no es válido.', 503);
    const user = process.env.SMTP_USER?.trim();
    let pass = process.env.SMTP_PASS;
    if (host.toLowerCase() === 'smtp.gmail.com') {
        validar(user && pass, 'Completa SMTP_USER y SMTP_PASS con la cuenta remitente y su contraseña de aplicación de Google.', 503);
        pass = pass.replace(/\s/g, '');
    }
    return nodemailer.createTransport({
        host, port,
        secure: process.env.SMTP_SECURE === undefined ? port === 465 : process.env.SMTP_SECURE === 'true',
        auth: user ? { user, pass } : undefined,
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000
    });
}

// Envía el mensaje y cierra la conexión SMTP al terminar.
export async function enviarCorreo(to: string, subject: string, text: string) {
    const transporte = crearTransporteCorreo();
    try {
        await transporte.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to, subject, text
        });
    } catch {
        validar(false, 'No se pudo enviar el correo. Revisa la configuración SMTP o inténtalo más tarde.', 503);
    } finally {
        transporte.close();
    }
}
