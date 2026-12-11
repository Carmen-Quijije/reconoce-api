import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { enviarCorreo } from '../src/services/correo.service.js';

function configurar(t: TestContext) {
    const variables = { MAIL_PROVIDER: 'brevo', BREVO_API_KEY: 'clave-de-prueba', MAIL_FROM_EMAIL: 'pruebas@tecnologicoliceocristiano.edu.ec' };
    const anteriores = Object.fromEntries(Object.keys(variables).map(clave => [clave, process.env[clave]]));
    Object.assign(process.env, variables);
    t.after(() => {
        for (const [clave, valor] of Object.entries(anteriores)) {
            if (valor === undefined) delete process.env[clave];
            else process.env[clave] = valor;
        }
    });
}

test('envía el código a Brevo por HTTPS con el remitente configurado', async t => {
    configurar(t);
    let llamada = false;
    t.mock.method(globalThis, 'fetch', async (url: string, opciones: RequestInit) => {
        llamada = true;
        assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
        assert.equal(opciones.method, 'POST');
        assert.equal((opciones.headers as Record<string, string>)['api-key'], 'clave-de-prueba');
        const mensaje = JSON.parse(String(opciones.body));
        assert.equal(mensaje.sender.email, process.env.MAIL_FROM_EMAIL);
        assert.equal(mensaje.to[0].email, 'destino@tecnologicoliceocristiano.edu.ec');
        assert.equal(mensaje.textContent, 'Tu código es 123456');
        return new Response('{"messageId":"prueba"}', { status: 201 });
    });
    await enviarCorreo('destino@tecnologicoliceocristiano.edu.ec', 'Verificación', 'Tu código es 123456');
    assert.equal(llamada, true);
});

test('rechaza errores de Brevo sin exponer su respuesta ni las credenciales', async t => {
    configurar(t);
    const mock = t.mock.method(globalThis, 'fetch', async () => new Response('informacion-privada', { status: 401 }));
    await assert.rejects(enviarCorreo('destino@tecnologicoliceocristiano.edu.ec', 'Prueba', 'Mensaje'), error => {
        assert.ok(error instanceof Error);
        assert.match(error.message, /Brevo rechazó/);
        assert.doesNotMatch(error.message, /informacion-privada|clave-de-prueba/);
        return true;
    });
    mock.mock.mockImplementation(async () => new Response('', { status: 429 }));
    await assert.rejects(enviarCorreo('destino@tecnologicoliceocristiano.edu.ec', 'Prueba', 'Mensaje'), /límite de envío/);
});

test('el fallo de red y la falta de clave no simulan un envío correcto', async t => {
    configurar(t);
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('detalle-privado'); });
    await assert.rejects(enviarCorreo('destino@tecnologicoliceocristiano.edu.ec', 'Prueba', 'Mensaje'), /No se pudo conectar/);
    delete process.env.BREVO_API_KEY;
    await assert.rejects(enviarCorreo('destino@tecnologicoliceocristiano.edu.ec', 'Prueba', 'Mensaje'), /Configura BREVO_API_KEY/);
});
