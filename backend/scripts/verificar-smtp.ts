import { crearTransporteCorreo } from '../src/services/correo.service.js';
// Comprueba conexión y autenticación SMTP sin enviar mensajes.
async function verificarSmtp() {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        throw new Error('Completa SMTP_HOST, SMTP_USER y SMTP_PASS en .env.');
    }
    const transporte = crearTransporteCorreo();
    try {
        await transporte.verify();
        console.log('SMTP: conexión y autenticación correctas. Prueba ahora el envío desde Crear cuenta.');
    }
    catch (error) {
        const codigo = error && typeof error === 'object' && 'code' in error ? String(error.code) : 'DESCONOCIDO';
        throw new Error(`No se pudo verificar SMTP (${codigo}). Revisa servidor, puerto, credenciales y permisos del proveedor.`);
    }
    finally {
        transporte.close();
    }
}
verificarSmtp().catch(error => {
    console.error(error instanceof Error ? error.message : 'No se pudo verificar SMTP.');
    process.exitCode = 1;
});
