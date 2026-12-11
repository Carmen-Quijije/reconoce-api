import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Pool, types, type PoolClient } from 'pg';

type Valor = string | number | bigint | null;
type Fila = Record<string, string | number | bigint | null>;
type Resultado = { changes: number; lastInsertRowid: number | bigint };

export function conexionPostgres(valor: string): string {
    const url = new URL(valor);
    if (['require', 'prefer', 'verify-ca'].includes(url.searchParams.get('sslmode') || '')) {
        url.searchParams.set('sslmode', 'verify-full');
    }
    return url.toString();
}

// Conserva los nombres de los campos compartidos entre SQLite y PostgreSQL.
export function sqlPostgres(sql: string): string {
    const campos = new Set(['carreraId', 'fotoUrl', 'creadoEn', 'autorId', 'destinatarioId', 'editadoEn',
        'reconocimientoId', 'usuarioId', 'expiraEn', 'codigoHash', 'enviadoEn']);
    let parametro = 0;
    return sql.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|\?|\b[A-Za-z_]\w*\b/g, palabra => {
        if (palabra === '?') return `$${++parametro}`;
        return campos.has(palabra) ? `"${palabra}"` : palabra;
    });
}

export function crearBase() {
    const postgres = Boolean(process.env.DATABASE_URL);
    if (process.env.RENDER === 'true' && !postgres) {
        throw new Error('Configura DATABASE_URL de Neon. No se utilizará SQLite temporal en Render.');
    }
    types.setTypeParser(20, valor => Number(valor));
    const pool = postgres ? new Pool({ connectionString: conexionPostgres(process.env.DATABASE_URL!), max: 5,
        connectionTimeoutMillis: 15000, idleTimeoutMillis: 10000, query_timeout: 15000, statement_timeout: 15000 }) : null;
    pool?.on('error', () => console.error('Se interrumpió una conexión inactiva con PostgreSQL.'));
    let sqlite: DatabaseSync | null = null;
    if (!pool) {
        const ruta = process.env.DB_PATH || './data/reconoce.sqlite';
        if (ruta !== ':memory:') mkdirSync(dirname(resolve(ruta)), { recursive: true });
        sqlite = new DatabaseSync(ruta);
    }
    const contexto = new AsyncLocalStorage<PoolClient | 'sqlite'>();
    let cola: Promise<unknown> = Promise.resolve();
    async function exclusivo<T>(accion: () => Promise<T>): Promise<T> {
        if (pool || contexto.getStore()) return accion();
        const siguiente = cola.then(accion, accion);
        cola = siguiente.catch(() => undefined);
        return siguiente;
    }
    async function consulta(sql: string, valores: Valor[] = []) {
        const cliente = contexto.getStore();
        return (cliente && cliente !== 'sqlite' ? cliente : pool!).query(sqlPostgres(sql), valores);
    }
    return {
        postgres,
        prepare(sql: string) {
            return {
                async all(...valores: Valor[]): Promise<Fila[]> {
                    return exclusivo(async () => pool ? (await consulta(sql, valores)).rows : sqlite!.prepare(sql).all(...valores) as Fila[]);
                },
                async get(...valores: Valor[]): Promise<Fila | undefined> {
                    return exclusivo(async () => pool ? (await consulta(sql, valores)).rows[0] : sqlite!.prepare(sql).get(...valores) as Fila | undefined);
                },
                async run(...valores: Valor[]): Promise<Resultado> {
                    return exclusivo(async () => {
                        if (!pool) {
                            const resultado = sqlite!.prepare(sql).run(...valores);
                            return { changes: Number(resultado.changes), lastInsertRowid: resultado.lastInsertRowid };
                        }
                        const tieneId = /^\s*INSERT\s+INTO\s+(usuario|reconocimiento)\s*\(/i.test(sql) && !/\bRETURNING\b/i.test(sql);
                        const resultado = await consulta(sql + (tieneId ? ' RETURNING id' : ''), valores);
                        return { changes: resultado.rowCount || 0, lastInsertRowid: resultado.rows[0]?.id || 0 };
                    });
                }
            };
        },
        async exec(sql: string): Promise<void> {
            await exclusivo(async () => { if (pool) await consulta(sql); else sqlite!.exec(sql); });
        },
        // Mantiene cada transacción en la misma conexión y evita cruces entre solicitudes.
        async transaccion<T>(accion: () => Promise<T>): Promise<T> {
            if (contexto.getStore()) return accion();
            return exclusivo(async () => {
                const cliente = pool ? await pool.connect() : 'sqlite';
                return contexto.run(cliente, async () => {
                    try {
                        if (cliente === 'sqlite') sqlite!.exec('BEGIN IMMEDIATE');
                        else await cliente.query('BEGIN');
                        const resultado = await accion();
                        if (cliente === 'sqlite') sqlite!.exec('COMMIT');
                        else await cliente.query('COMMIT');
                        return resultado;
                    } catch (error) {
                        if (cliente === 'sqlite') sqlite!.exec('ROLLBACK');
                        else await cliente.query('ROLLBACK');
                        throw error;
                    } finally { if (cliente !== 'sqlite') cliente.release(); }
                });
            });
        },
        async close() { if (pool) await pool.end(); else sqlite!.close(); }
    };
}
