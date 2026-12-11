import nodemailer from 'nodemailer';
import { validar } from './seguridad.service.js';

export function correoConfigurado(): boolean {
    return process.env.MAIL_PROVIDER === 'brevo'
        ? Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL)
        : Boolean(process.env.SMTP_HOST);
}

// Envía por HTTPS para funcionar en Render Free sin puertos SMTP.
async function enviarPorBrevo(to: string, subject: string, text: string) {
    validar(process.env.BREVO_API_KEY && process.env.MAIL_FROM_EMAIL,
        'Configura BREVO_API_KEY y MAIL_FROM_EMAIL para enviar los códigos.', 503);
    try {
        const respuesta = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
                sender: { email: process.env.MAIL_FROM_EMAIL, name: process.env.MAIL_FROM_NAME || 'Reconoce' },
                to: [{ email: to }], subject, textContent: text
            }),
            signal: AbortSignal.timeout(15000)
        });
        validar(respuesta.ok, respuesta.status === 401 || respuesta.status === 403
            ? 'Brevo rechazó la configuración. Revisa la clave API y el remitente verificado.'
            : respuesta.status === 429 ? 'Se alcanzó el límite de envío de correo. Inténtalo más tarde.'
            : 'Brevo no pudo aceptar el correo. Revisa el estado de la cuenta y del remitente.', 503);
    } catch (error) {
        if (error instanceof Error && 'status' in error) throw error;
        validar(false, 'No se pudo conectar con el servicio de correo. Inténtalo más tarde.', 503);
    }
}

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
    if (process.env.MAIL_PROVIDER === 'brevo') return enviarPorBrevo(to, subject, text);
    validar(process.env.RENDER !== 'true' || process.env.MAIL_PROVIDER === 'smtp',
        'Configura MAIL_PROVIDER=brevo para enviar correo desde Render gratuito.', 503);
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
