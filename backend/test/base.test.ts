import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearBase, sqlPostgres } from '../src/config/base.js';

test('adapta parámetros y columnas de PostgreSQL conservando los literales SQL', () => {
    assert.equal(sqlPostgres("SELECT usuarioId, 'fotoUrl ?' AS texto FROM sesion WHERE expiraEn > ? AND token = ?"),
        "SELECT \"usuarioId\", 'fotoUrl ?' AS texto FROM sesion WHERE \"expiraEn\" > $1 AND token = $2");
});

test('una transacción fallida no revierte consultas de otra solicitud', async () => {
    const anteriores = { DB_PATH: process.env.DB_PATH, DATABASE_URL: process.env.DATABASE_URL, RENDER: process.env.RENDER };
    delete process.env.DATABASE_URL;
    delete process.env.RENDER;
    process.env.DB_PATH = ':memory:';
    const db = crearBase();
    try {
        await db.exec('CREATE TABLE prueba (id INTEGER PRIMARY KEY)');
        let liberar!: () => void;
        let avisarInicio!: () => void;
        const espera = new Promise<void>(resolve => { liberar = resolve; });
        const inicio = new Promise<void>(resolve => { avisarInicio = resolve; });
        const fallida = db.transaccion(async () => {
            await db.prepare('INSERT INTO prueba (id) VALUES (?)').run(1);
            avisarInicio();
            await espera;
            throw new Error('revertir');
        });
        const comprobar = assert.rejects(fallida, /revertir/);
        await inicio;
        const independiente = db.prepare('INSERT INTO prueba (id) VALUES (?)').run(2);
        liberar();
        await comprobar;
        await independiente;
        assert.deepEqual((await db.prepare('SELECT * FROM prueba').all()).map(fila => fila.id), [2]);
    } finally {
        await db.close();
        for (const [clave, valor] of Object.entries(anteriores)) {
            if (valor === undefined) delete process.env[clave];
            else process.env[clave] = valor;
        }
    }
});
