import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { SpawnSyncOptionsWithStringEncoding } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
const temporal = mkdtempSync(join(tmpdir(), 'reconoce-test-'));
process.env.DB_PATH = join(temporal, 'pruebas.sqlite');
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
else delete process.env.DATABASE_URL;
delete process.env.RENDER;
process.env.SEED_DEMO = 'true';
process.env.RECUPERACION_LOCAL = 'true';
process.env.REGISTRO_LOCAL = 'true';
process.env.NODE_ENV = 'test';
for (const clave of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM',
    'BREVO_API_KEY', 'MAIL_PROVIDER', 'MAIL_FROM_EMAIL']) delete process.env[clave];
const { default: app } = await import('../app.js');
const { default: db } = await import('../src/config/db.js');
let servidor: Server;
let base: string;
let numero = 0;
before(async () => {
    servidor = app.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => servidor.once('listening', resolve));
    base = 'http://127.0.0.1:' + (servidor.address() as AddressInfo).port;
});
after(async () => {
    await new Promise<void>((resolve, reject) => servidor.close(error => error ? reject(error) : resolve()));
    await db.close();
    rmSync(temporal, { recursive: true, force: true });
});
async function solicitar(ruta: string, metodo = 'GET', datos?: unknown, token?: string) {
    const respuesta = await fetch(base + '/api' + ruta, {
        method: metodo,
        headers: { ...(datos === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: datos === undefined ? undefined : JSON.stringify(datos)
    });
    return { estado: respuesta.status, cuerpo: respuesta.status === 204 ? null : await respuesta.json() };
}
async function login(identificador = 'ana.martinez', contrasena = 'AnaDemo123!') {
    const resultado = await solicitar('/auth/login', 'POST', { identificador, contrasena });
    assert.equal(resultado.estado, 200);
    return resultado.cuerpo.token;
}
async function nuevaCuenta() {
    numero++;
    const datos = {
        nombre: 'Cuenta de Prueba ' + numero, usuario: 'pruebas.' + numero,
        correo: 'pruebas.' + numero + '@tecnologicoliceocristiano.edu.ec',
        carreraId: 1, contrasena: 'Pruebas123!', aceptaTerminos: true
    };
    const envio = await solicitar('/auth/codigo-registro', 'POST', { correo: datos.correo });
    assert.equal(envio.estado, 200);
    const creada = await solicitar('/auth/registrar', 'POST', { ...datos, codigo: envio.cuerpo.codigoLocal });
    assert.equal(creada.estado, 201);
    return { ...datos, id: creada.cuerpo.id, token: await login(datos.usuario, datos.contrasena) };
}
test('protege las rutas privadas y conserva públicas las carreras', async () => {
    assert.equal((await solicitar('/carreras')).estado, 200);
    for (const ruta of ['/perfil', '/usuarios', '/reconocimientos', '/estadisticas']) {
        assert.equal((await solicitar(ruta)).estado, 401);
    }
    assert.equal((await solicitar('/auth/login', 'POST', { identificador: 'ana.martinez', contrasena: 'incorrecta' })).estado, 401);
});
test('el registro exige código institucional vigente, limita intentos y no permite reutilizarlo', async () => {
    const datos = { nombre: 'Verificación de correo', usuario: 'verifica.correo', correo: 'verifica@tecnologicoliceocristiano.edu.ec', carreraId: 1, contrasena: 'Pruebas123!', aceptaTerminos: true };
    assert.equal((await solicitar('/auth/registrar', 'POST', datos)).estado, 400);
    assert.equal((await solicitar('/auth/codigo-registro', 'POST', { correo: 'persona@gmail.com' })).estado, 400);
    assert.equal((await solicitar('/auth/codigo-registro', 'POST', { correo: 'persona@tecnologicoliceocristiano.edu.ec.ejemplo.com' })).estado, 400);
    const envio = await solicitar('/auth/codigo-registro', 'POST', { correo: datos.correo });
    assert.equal(envio.estado, 200);
    assert.match(envio.cuerpo.codigoLocal, /^\d{6}$/);
    assert.equal((await solicitar('/auth/codigo-registro', 'POST', { correo: datos.correo })).estado, 429);
    assert.equal((await solicitar('/auth/login', 'POST', { identificador: datos.usuario, contrasena: datos.contrasena })).estado, 401);
    const codigo = envio.cuerpo.codigoLocal;
    const registro = (await db.prepare('SELECT * FROM verificacion_registro WHERE correo = ?').get(datos.correo))!;
    assert.notEqual(registro.codigoHash, codigo);
    for (let i = 0; i < 5; i++)
        assert.equal((await solicitar('/auth/registrar', 'POST', { ...datos, codigo: '000000' })).estado, 400);
    assert.equal((await solicitar('/auth/registrar', 'POST', { ...datos, codigo })).estado, 400);
    await db.prepare('UPDATE verificacion_registro SET intentos = 0, expiraEn = 0 WHERE correo = ?').run(datos.correo);
    assert.equal((await solicitar('/auth/registrar', 'POST', { ...datos, codigo })).estado, 400);
    await db.prepare('UPDATE verificacion_registro SET expiraEn = ? WHERE correo = ?').run(Date.now() + 60000, datos.correo);
    assert.equal((await solicitar('/auth/registrar', 'POST', { ...datos, codigo })).estado, 201);
    assert.equal(await db.prepare('SELECT * FROM verificacion_registro WHERE correo = ?').get(datos.correo), undefined);
    const token = await login(datos.usuario, datos.contrasena);
    assert.equal((await solicitar('/perfil', 'PATCH', { correo: 'otro@tecnologicoliceocristiano.edu.ec' }, token)).estado, 400);
});
test('valida registro, evita duplicados y almacena hashes sin exponerlos', async () => {
    const cuenta = await nuevaCuenta();
    assert.equal((await solicitar('/auth/registrar', 'POST', cuenta)).estado, 409);
    assert.equal((await solicitar('/auth/registrar', 'POST', { ...cuenta, usuario: 'otra.cuenta', correo: 'correo@gmail.com' })).estado, 400);
    const perfil = await solicitar('/perfil', 'GET', undefined, cuenta.token);
    assert.equal(perfil.cuerpo.nombre, cuenta.nombre);
    assert.equal(perfil.cuerpo.contrasena, undefined);
    assert.equal(perfil.cuerpo.rol, 'usuario');
    const guardada = await db.prepare('SELECT contrasena FROM usuario WHERE id = ?').get(cuenta.id);
    assert.ok(guardada && typeof guardada.contrasena === 'string');
    assert.notEqual(guardada.contrasena, cuenta.contrasena);
    assert.match(guardada.contrasena, /^[a-f0-9]+:[a-f0-9]+$/);
    const sesion = await db.prepare('SELECT token FROM sesion WHERE usuarioId = ?').get(cuenta.id);
    assert.ok(sesion);
    assert.notEqual(sesion.token, cuenta.token);
});
test('rechaza fotos inválidas y permite modificar perfil y retirar una foto', async () => {
    const cuenta = await nuevaCuenta();
    const foto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=';
    assert.equal((await solicitar('/perfil/foto', 'PUT', { fotoUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }, cuenta.token)).estado, 400);
    assert.equal((await solicitar('/perfil/foto', 'PUT', { fotoUrl: 'data:image/png;base64,YWJj' }, cuenta.token)).estado, 400);
    assert.equal((await solicitar('/perfil/foto', 'PUT', { fotoUrl: foto }, cuenta.token)).cuerpo.fotoUrl, foto);
    const editada = await solicitar('/perfil', 'PATCH', { nombre: 'Perfil actualizado', carreraId: 2, rol: 'admin', fotoUrl: null }, cuenta.token);
    assert.equal(editada.estado, 200);
    assert.equal(editada.cuerpo.nombre, 'Perfil actualizado');
    assert.equal(editada.cuerpo.carrera, 'Administración');
    assert.equal(editada.cuerpo.rol, 'usuario');
    assert.equal(editada.cuerpo.fotoUrl, null);
    const invalida = await solicitar('/perfil', 'PATCH', { nombre: 'Cambio inválido', fotoUrl: 'invalida' }, cuenta.token);
    assert.equal(invalida.estado, 400);
    assert.equal((await solicitar('/perfil', 'GET', undefined, cuenta.token)).cuerpo.nombre, 'Perfil actualizado');
});
test('respeta autoría, filtra por persona y carrera y devuelve listas vacías', async () => {
    const cuenta = await nuevaCuenta();
    const otra = await nuevaCuenta();
    const resultado = await solicitar('/reconocimientos', 'POST', { destinatarioId: 2, mensaje: 'Gracias por compartir lo que sabes.', cualidad: 'Generosidad' }, cuenta.token);
    assert.equal(resultado.estado, 201);
    const id = resultado.cuerpo.id;
    assert.equal((await solicitar('/reconocimientos', 'POST', { destinatarioId: cuenta.id, mensaje: 'Para mí' }, cuenta.token)).estado, 400);
    assert.equal((await solicitar('/reconocimientos/' + id, 'PATCH', { mensaje: 'Ajeno' }, otra.token)).estado, 403);
    assert.equal((await solicitar('/reconocimientos/' + id, 'DELETE', undefined, otra.token)).estado, 403);
    const editada = await solicitar('/reconocimientos/' + id, 'PATCH', { mensaje: 'Gracias por tu paciencia.', cualidad: 'Compañerismo' }, cuenta.token);
    assert.equal(editada.cuerpo.mensaje, 'Gracias por tu paciencia.');
    assert.ok(editada.cuerpo.editadoEn);
    const filtrados = await solicitar('/reconocimientos?vista=enviados&buscar=' + encodeURIComponent(cuenta.usuario), 'GET', undefined, cuenta.token);
    assert.equal(filtrados.cuerpo.length, 1);
    assert.deepEqual((await solicitar('/reconocimientos?vista=recibidos', 'GET', undefined, otra.token)).cuerpo, []);
    const carrera = await solicitar('/reconocimientos?vista=carrera', 'GET', undefined, cuenta.token);
    assert.ok(carrera.cuerpo.some((item: {
        id: number;
    }) => item.id === id));
    assert.equal((await solicitar('/reconocimientos?vista=invalida', 'GET', undefined, cuenta.token)).estado, 400);
    assert.equal((await solicitar('/reconocimientos/' + id, 'DELETE', undefined, cuenta.token)).estado, 204);
    assert.equal((await solicitar('/reconocimientos/' + id, 'PATCH', { mensaje: 'Ya no existe' }, cuenta.token)).estado, 404);
});
test('Me gusta, adhesiones y valoraciones son independientes e idempotentes', async () => {
    const cuenta = await nuevaCuenta();
    const autor = await login('lucia.torres', 'LuciaDemo123!');
    const id = 1;
    for (let intento = 0; intento < 2; intento++) {
        const estrella = await solicitar('/reconocimientos/' + id + '/estrella', 'PUT', { activa: true }, cuenta.token);
        assert.equal(estrella.cuerpo.estrellas, 1);
        assert.equal(estrella.cuerpo.estrellaActiva, true);
    }
    const gusta = await solicitar('/reconocimientos/1/me-gusta', 'PUT', { activa: true }, cuenta.token);
    assert.equal(gusta.cuerpo.meGusta, 1);
    assert.equal(gusta.cuerpo.estrellas, 1);
    assert.equal((await solicitar('/reconocimientos/1/valoracion', 'PUT', { valor: 4 }, cuenta.token)).cuerpo.miValoracion, 4);
    assert.equal((await solicitar('/reconocimientos/1/valoracion', 'PUT', { valor: 6 }, cuenta.token)).estado, 400);
    assert.equal((await solicitar('/reconocimientos/1/estrella', 'PUT', { activa: true }, autor)).estado, 403);
    assert.equal((await solicitar('/reconocimientos/1/valoracion', 'PUT', { valor: 5 }, autor)).estado, 403);
    const retirada = await solicitar('/reconocimientos/1/estrella', 'PUT', { activa: false }, cuenta.token);
    assert.equal(retirada.cuerpo.estrellas, 0);
    assert.equal(retirada.cuerpo.meGusta, 1);
    assert.equal(retirada.cuerpo.miValoracion, 4);
    const sinVoto = await solicitar('/reconocimientos/1/valoracion', 'PUT', { valor: 0 }, cuenta.token);
    assert.equal(sinVoto.cuerpo.valoraciones, 0);
});
test('recuperación de un solo uso invalida sesiones y la contraseña anterior', async () => {
    const cuenta = await nuevaCuenta();
    const resultado = await solicitar('/auth/recuperar-contrasena', 'POST', { correo: cuenta.correo });
    assert.equal(resultado.estado, 200);
    const token = new URL(resultado.cuerpo.enlaceLocal).searchParams.get('token');
    const nueva = { token, contrasena: 'NuevaClave123!', confirmacion: 'NuevaClave123!' };
    assert.equal((await solicitar('/auth/restablecer-contrasena', 'POST', { ...nueva, confirmacion: 'NoCoincide123!' })).estado, 400);
    assert.equal((await solicitar('/auth/restablecer-contrasena', 'POST', nueva)).estado, 200);
    assert.equal((await solicitar('/perfil', 'GET', undefined, cuenta.token)).estado, 401);
    assert.equal((await solicitar('/auth/login', 'POST', { identificador: cuenta.usuario, contrasena: cuenta.contrasena })).estado, 401);
    assert.ok(await login(cuenta.usuario, nueva.contrasena));
    assert.equal((await solicitar('/auth/restablecer-contrasena', 'POST', nueva)).estado, 400);
});
test('rechaza enlaces vencidos y no publica enlaces locales en producción', async () => {
    const cuenta = await nuevaCuenta();
    const respuesta = await solicitar('/auth/recuperar-contrasena', 'POST', { correo: cuenta.correo });
    const token = new URL(respuesta.cuerpo.enlaceLocal).searchParams.get('token');
    await db.prepare('UPDATE recuperacion SET expiraEn = 0 WHERE usuarioId = ?').run(cuenta.id);
    assert.equal((await solicitar('/auth/restablecer-contrasena', 'POST', { token, contrasena: 'NuevaClave123!', confirmacion: 'NuevaClave123!' })).estado, 400);
    process.env.NODE_ENV = 'production';
    try {
        const produccion = await solicitar('/auth/recuperar-contrasena', 'POST', { correo: cuenta.correo });
        assert.equal(produccion.estado, 503);
        assert.equal(produccion.cuerpo.enlaceLocal, undefined);
    }
    finally {
        process.env.NODE_ENV = 'test';
    }
});
test('el envío SMTP usa el servidor configurado y no devuelve el enlace al cliente', async () => {
    const cuenta = await nuevaCuenta();
    let correo = '';
    const smtp = createServer(socket => {
        socket.setEncoding('utf8');
        socket.write('220 localhost SMTP de pruebas\r\n');
        let pendiente = '';
        let recibiendo = false;
        socket.on('data', datos => {
            pendiente += datos;
            let fin;
            while ((fin = pendiente.indexOf('\r\n')) >= 0) {
                const linea = pendiente.slice(0, fin);
                pendiente = pendiente.slice(fin + 2);
                if (recibiendo) {
                    if (linea === '.') {
                        recibiendo = false;
                        socket.write('250 Aceptado\r\n');
                    }
                    else
                        correo += linea + '\n';
                }
                else if (/^EHLO|^HELO/.test(linea))
                    socket.write('250 localhost\r\n');
                else if (linea === 'DATA') {
                    recibiendo = true;
                    socket.write('354 Enviar mensaje\r\n');
                }
                else if (linea === 'QUIT')
                    socket.end('221 Adiós\r\n');
                else
                    socket.write('250 OK\r\n');
            }
        });
    });
    smtp.listen(0, '127.0.0.1');
    await new Promise<void>(resolve => smtp.once('listening', resolve));
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String((smtp.address() as AddressInfo).port);
    process.env.SMTP_FROM = 'reconoce@tecnologicoliceocristiano.edu.ec';
    process.env.RECUPERACION_LOCAL = 'false';
    try {
        const resultado = await solicitar('/auth/recuperar-contrasena', 'POST', { correo: cuenta.correo });
        assert.equal(resultado.estado, 200);
        assert.equal(resultado.cuerpo.enlaceLocal, undefined);
        assert.ok(correo.includes(cuenta.correo));
        assert.match(correo, /recuperar-contrasena/);
        correo = '';
        process.env.REGISTRO_LOCAL = 'false';
        const registro = await solicitar('/auth/codigo-registro', 'POST', { correo: 'envio.real@tecnologicoliceocristiano.edu.ec' });
        assert.equal(registro.estado, 200);
        assert.equal(registro.cuerpo.codigoLocal, undefined);
        assert.ok(correo.includes('envio.real@tecnologicoliceocristiano.edu.ec'));
        assert.match(correo, /\b\d{6}\b/);
    }
    finally {
        delete process.env.SMTP_HOST;
        process.env.REGISTRO_LOCAL = 'true';
        delete process.env.SMTP_PORT;
        delete process.env.SMTP_FROM;
        process.env.RECUPERACION_LOCAL = 'true';
        await new Promise<void>((resolve, reject) => smtp.close(error => error ? reject(error) : resolve()));
    }
});
test('solo administración puede suspender y eliminar; la suspensión revoca sesiones', async () => {
    const cuenta = await nuevaCuenta();
    const admin = await login('admin.tlc', 'AdminDemo123!');
    assert.equal((await solicitar('/usuarios/2/suspension', 'PATCH', { suspendida: true }, cuenta.token)).estado, 403);
    assert.equal((await solicitar('/usuarios/4', 'DELETE', undefined, admin)).estado, 403);
    assert.equal((await solicitar('/usuarios/' + cuenta.id + '/suspension', 'PATCH', { suspendida: true }, admin)).estado, 200);
    assert.equal((await solicitar('/perfil', 'GET', undefined, cuenta.token)).estado, 401);
    assert.equal((await solicitar('/auth/login', 'POST', { identificador: cuenta.usuario, contrasena: cuenta.contrasena })).estado, 403);
    await solicitar('/usuarios/' + cuenta.id + '/suspension', 'PATCH', { suspendida: false }, admin);
    const token = await login(cuenta.usuario, cuenta.contrasena);
    assert.equal((await solicitar('/usuarios/' + cuenta.id, 'DELETE', undefined, admin)).estado, 204);
    assert.equal((await solicitar('/perfil', 'GET', undefined, token)).estado, 401);
    assert.equal((await db.prepare('SELECT COUNT(*) AS total FROM sesion WHERE usuarioId = ?').get(cuenta.id))!.total, 0);
});
test('los datos y las sesiones persisten al abrir la base desde otro proceso', async () => {
    const cuenta = await nuevaCuenta();
    const moduloDb = new URL('../src/config/db.js', import.meta.url).href;
    const codigo = `import db from ${JSON.stringify(moduloDb)};
        const usuario = await db.prepare('SELECT nombre FROM usuario WHERE id = ?').get(${cuenta.id});
        const sesiones = await db.prepare('SELECT COUNT(*) AS total FROM sesion WHERE usuarioId = ?').get(${cuenta.id});
        console.log(JSON.stringify({ nombre: usuario.nombre, sesiones: sesiones.total }));
        await db.close();`;
    const proceso = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { env: process.env, encoding: 'utf8' });
    assert.equal(proceso.status, 0, proceso.stderr);
    const datos = JSON.parse(proceso.stdout);
    assert.equal(datos.nombre, cuenta.nombre);
    assert.ok(datos.sesiones > 0);
    assert.equal((await solicitar('/auth/logout', 'POST', undefined, cuenta.token)).estado, 204);
    assert.equal((await solicitar('/perfil', 'GET', undefined, cuenta.token)).estado, 401);
});
test('rechaza JSON mal formado y devuelve 404 para rutas inexistentes', async () => {
    const respuesta = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{invalido' });
    assert.equal(respuesta.status, 400);
    const token = await login();
    assert.equal((await solicitar('/ruta-inexistente', 'GET', undefined, token)).estado, 404);
});
test('Recordarme extiende la duración y una sesión vencida pierde acceso', async () => {
    const cuenta = await nuevaCuenta();
    const resultado = await solicitar('/auth/login', 'POST', { identificador: cuenta.usuario, contrasena: cuenta.contrasena, recordarme: true });
    assert.equal(resultado.estado, 200);
    assert.ok(resultado.cuerpo.expiraEn > Date.now() + 29 * 24 * 60 * 60 * 1000);
    await db.prepare('UPDATE sesion SET expiraEn = 0 WHERE usuarioId = ?').run(cuenta.id);
    assert.equal((await solicitar('/perfil', 'GET', undefined, resultado.cuerpo.token)).estado, 401);
});
test('el comando de administración crea una sola cuenta sin datos de ejemplo', () => {
    const opciones: SpawnSyncOptionsWithStringEncoding = {
        env: {
            ...process.env, DATABASE_URL: '', TEST_DATABASE_URL: '', DB_PATH: join(temporal, 'admin.sqlite'), SEED_DEMO: 'false', NODE_ENV: 'production',
            ADMIN_NOMBRE: 'Administración de Prueba', ADMIN_USUARIO: 'admin.prueba',
            ADMIN_CORREO: 'admin.prueba@tecnologicoliceocristiano.edu.ec', ADMIN_CARRERA_ID: '1', ADMIN_PASSWORD: 'PruebaAdmin123!'
        },
        encoding: 'utf8'
    };
    const primera = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/crear-admin.js', import.meta.url))], opciones);
    assert.equal(primera.status, 0, primera.stderr);
    const segunda = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/crear-admin.js', import.meta.url))], opciones);
    assert.equal(segunda.status, 1);
    assert.match(segunda.stderr, /Ya existe una cuenta administradora/);
});
test('limita los intentos repetidos de autenticación', async () => {
    let resultado: Awaited<ReturnType<typeof solicitar>> | undefined;
    for (let intento = 0; intento < 31; intento++) {
        resultado = await solicitar('/auth/login', 'POST', { identificador: 'no.existe', contrasena: 'Incorrecta123!' });
    }
    assert.ok(resultado);
    assert.equal(resultado.estado, 429);
});
