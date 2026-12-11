import { Pool } from 'pg';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { conexionPostgres } from '../src/config/base.js';

// Ejecuta la suite en un esquema temporal; nunca usa las tablas reales de Reconoce.
async function probar() {
    if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL.');
    const conexion = new URL(conexionPostgres(process.env.DATABASE_URL));
    conexion.hostname = conexion.hostname.replace('-pooler.', '.');
    const esquema = 'prueba_reconoce_' + randomBytes(6).toString('hex');
    const pool = new Pool({ connectionString: conexion.toString(), max: 1, connectionTimeoutMillis: 15000 });
    let creado = false;
    try {
        await pool.query(`CREATE SCHEMA "${esquema}"`);
        creado = true;
        conexion.searchParams.set('options', `-c search_path=${esquema}`);
        const codigo = await new Promise<number>((resolve, reject) => {
            const proceso = spawn(process.execPath, ['--test', fileURLToPath(new URL('../test/api.test.js', import.meta.url))], {
                env: { ...process.env, TEST_DATABASE_URL: conexion.toString() }, stdio: 'inherit'
            });
            proceso.once('error', reject);
            proceso.once('exit', valor => resolve(valor ?? 1));
            process.once('SIGINT', () => proceso.kill('SIGINT'));
        });
        if (codigo !== 0) throw new Error('Hay pruebas de PostgreSQL que no pasaron.');
        console.log('Pruebas de Neon correctas. Las cuentas reales no se modificaron.');
    } finally {
        if (creado) await pool.query(`DROP SCHEMA "${esquema}" CASCADE`);
        await pool.end();
    }
}

probar().catch(() => { console.error('No se completaron las pruebas en Neon. Revisa la conexión y los resultados anteriores.'); process.exitCode = 1; });
