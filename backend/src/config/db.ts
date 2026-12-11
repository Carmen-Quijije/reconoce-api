import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { protegerContrasena } from '../services/seguridad.service.js';

// Abre la base SQLite y crea su carpeta si todavía no existe.
const ruta = process.env.DB_PATH || './data/reconoce.sqlite';
if (ruta !== ':memory:') mkdirSync(dirname(resolve(ruta)), { recursive: true });
const db = new DatabaseSync(ruta);
// Crea las tablas, relaciones e índices necesarios sin borrar datos existentes.
db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS carrera (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS usuario (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        usuario TEXT NOT NULL UNIQUE COLLATE NOCASE,
        correo TEXT NOT NULL UNIQUE COLLATE NOCASE,
        carreraId INTEGER NOT NULL REFERENCES carrera(id),
        rol TEXT NOT NULL DEFAULT 'usuario' CHECK (rol IN ('usuario', 'admin')),
        fotoUrl TEXT,
        contrasena TEXT NOT NULL,
        suspendida INTEGER NOT NULL DEFAULT 0,
        creadoEn TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS unico_admin ON usuario(rol) WHERE rol = 'admin';
    CREATE TABLE IF NOT EXISTS reconocimiento (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        autorId INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        destinatarioId INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        mensaje TEXT NOT NULL CHECK (length(mensaje) BETWEEN 1 AND 500),
        cualidad TEXT NOT NULL DEFAULT 'Amabilidad',
        creadoEn TEXT NOT NULL,
        editadoEn TEXT,
        CHECK (autorId <> destinatarioId)
    );
    CREATE TABLE IF NOT EXISTS reaccion (
        reconocimientoId INTEGER NOT NULL REFERENCES reconocimiento(id) ON DELETE CASCADE,
        usuarioId INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        tipo TEXT NOT NULL CHECK (tipo IN ('me-gusta', 'estrella', 'valoracion')),
        valor INTEGER NOT NULL DEFAULT 1 CHECK (valor BETWEEN 1 AND 5),
        PRIMARY KEY (reconocimientoId, usuarioId, tipo)
    );
    CREATE TABLE IF NOT EXISTS sesion (
        token TEXT PRIMARY KEY,
        usuarioId INTEGER NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
        expiraEn INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS recuperacion (
        token TEXT PRIMARY KEY,
        usuarioId INTEGER NOT NULL UNIQUE REFERENCES usuario(id) ON DELETE CASCADE,
        expiraEn INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS verificacion_registro (
        correo TEXT PRIMARY KEY,
        codigoHash TEXT NOT NULL,
        expiraEn INTEGER NOT NULL,
        enviadoEn INTEGER NOT NULL,
        intentos INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS reconocimientos_destinatario ON reconocimiento(destinatarioId);
    CREATE INDEX IF NOT EXISTS reconocimientos_autor ON reconocimiento(autorId);
`);
// Registra las carreras disponibles sin duplicarlas.
db.prepare('INSERT OR IGNORE INTO carrera (id, nombre) VALUES (?, ?)').run(1, 'Desarrollo de Software');
db.prepare('INSERT OR IGNORE INTO carrera (id, nombre) VALUES (?, ?)').run(2, 'Administración');
db.prepare('INSERT OR IGNORE INTO carrera (id, nombre) VALUES (?, ?)').run(3, 'Acción Pastoral');
db.prepare('INSERT OR IGNORE INTO carrera (id, nombre) VALUES (?, ?)').run(4, 'Pedagogía');

// Carga cuentas y publicaciones de ejemplo solo cuando se habilita expresamente.
const datosDemo = process.env.SEED_DEMO === 'true' && process.env.NODE_ENV !== 'production';
if (datosDemo && db.prepare('SELECT COUNT(*) AS total FROM usuario').get()!.total === 0) {
    const insertar = db.prepare(`INSERT INTO usuario
        (nombre, usuario, correo, carreraId, rol, fotoUrl, contrasena, creadoEn) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    const personas: [string, string, number, string, string | null, string][] = [
        ['Ana Martínez', 'ana.martinez', 1, 'usuario', 'ana', 'AnaDemo123!'],
        ['Pedro Ramírez', 'pedro.ramirez', 1, 'usuario', 'pedro', 'PedroDemo123!'],
        ['Lucía Torres', 'lucia.torres', 2, 'usuario', 'lucia', 'LuciaDemo123!'],
        ['Administración ISTLC', 'admin.tlc', 2, 'admin', null, 'AdminDemo123!']
    ];
    db.exec('BEGIN');
    try {
        for (const [nombre, usuario, carreraId, rol, foto, contrasena] of personas) {
            insertar.run(nombre, usuario, `${usuario}@tecnologicoliceocristiano.edu.ec`, carreraId, rol,
                foto ? `/imagenes/${foto}.svg` : null, protegerContrasena(contrasena), '2026-08-01T12:00:00.000Z');
        }
        const reconocimiento = db.prepare(`INSERT INTO reconocimiento
            (autorId, destinatarioId, mensaje, cualidad, creadoEn) VALUES (?, ?, ?, ?, ?)`);
        reconocimiento.run(3, 2, 'Quiero reconocer a Pedrito por ser el más amable del tecnológico. Siempre nos recibe con una sonrisa y está dispuesto a ayudar. ¡Gracias por ser así!', 'Amabilidad', '2026-12-10T14:00:00.000Z');
        reconocimiento.run(3, 1, 'Reconozco a Ana por compartir sus apuntes y explicarnos con tanta paciencia. ¡Contigo aprender se siente más fácil!', 'Generosidad', '2026-12-09T18:00:00.000Z');
        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
}

export default db;
