import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';

// Copia los datos reales a una base Neon vacía sin trasladar sesiones ni códigos.
async function migrar() {
    if (!process.env.DATABASE_URL) throw new Error('Completa DATABASE_URL en .env antes de migrar.');
    const ruta = process.env.DB_PATH || './data/reconoce.sqlite';
    if (!existsSync(ruta)) throw new Error('No se encontró la base SQLite de origen. Revisa DB_PATH.');
    const origen = new DatabaseSync(ruta, { readOnly: true });
    const { default: destino } = await import('../src/config/db.js');
    const tablas = {
        carrera: ['id', 'nombre'],
        usuario: ['id', 'nombre', 'usuario', 'correo', 'carreraId', 'rol', 'fotoUrl', 'contrasena', 'suspendida', 'creadoEn'],
        reconocimiento: ['id', 'autorId', 'destinatarioId', 'mensaje', 'cualidad', 'creadoEn', 'editadoEn'],
        reaccion: ['reconocimientoId', 'usuarioId', 'tipo', 'valor']
    };
    try {
        await destino.transaccion(async () => {
            // Impide mezclar o sobrescribir cuentas que ya existan en Neon.
            const cuentas = await destino.prepare('SELECT COUNT(*) AS total FROM usuario').get();
            if (Number(cuentas?.total) !== 0) throw new Error('Neon ya contiene usuarios. Se canceló la migración para protegerlos.');
            for (const [tabla, columnas] of Object.entries(tablas)) {
                const registros = origen.prepare(`SELECT * FROM ${tabla}`).all();
                const consulta = `INSERT INTO ${tabla} (${columnas.join(', ')}) VALUES (${columnas.map(() => '?').join(', ')})`
                    + (tabla === 'carrera' ? ' ON CONFLICT DO NOTHING' : '');
                for (const fila of registros) {
                    const valores = columnas.map(columna => {
                        const valor = fila[columna];
                        if (valor === undefined || valor instanceof Uint8Array) throw new Error('Formato de datos no compatible.');
                        return valor;
                    });
                    await destino.prepare(consulta).run(...valores);
                }
                console.log(`${tabla}: ${registros.length} registros procesados.`);
            }
            await destino.exec("SELECT setval(pg_get_serial_sequence('usuario', 'id'), COALESCE(MAX(id), 1), COUNT(*) > 0) FROM usuario");
            await destino.exec("SELECT setval(pg_get_serial_sequence('reconocimiento', 'id'), COALESCE(MAX(id), 1), COUNT(*) > 0) FROM reconocimiento");
        });
        console.log('Migración completada. La base SQLite original se conserva.');
    } finally { origen.close(); await destino.close(); }
}

migrar().catch(error => {
    console.error(error instanceof Error && !('severity' in error) ? error.message : 'La migración falló. No se guardaron cambios en Neon.');
    process.exitCode = 1;
});
