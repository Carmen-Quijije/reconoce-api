import { Pool } from 'pg';
import { conexionPostgres } from '../src/config/base.js';

// Comprueba Neon sin modificar tablas ni mostrar la cadena de conexión.
if (!process.env.DATABASE_URL) {
    console.error('Completa DATABASE_URL en .env con la cadena de Neon.');
    process.exitCode = 1;
} else {
    const pool = new Pool({ connectionString: conexionPostgres(process.env.DATABASE_URL), max: 1, connectionTimeoutMillis: 15000 });
    try {
        await pool.query('SELECT 1');
        console.log('Neon: conexión correcta. La cadena de conexión no se ha mostrado.');
        const tablas = await pool.query("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public' ORDER BY tablename");
        console.log('Tablas actuales: ' + (tablas.rows.map(fila => fila.tablename).join(', ') || 'ninguna'));
    } catch {
        console.error('No se pudo conectar con Neon. Revisa DATABASE_URL, la contraseña y el acceso a Internet.');
        process.exitCode = 1;
    } finally { await pool.end(); }
}
