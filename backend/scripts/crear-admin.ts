import db from '../src/config/db.js';
import { validarDatos } from '../src/services/auth.service.js';
import { validarContrasena, protegerContrasena } from '../src/services/seguridad.service.js';
import * as usuarioRepo from '../src/repos/usuario.repo.js';
// Crea la primera cuenta administradora con las variables de entorno.
try {
    if (await db.prepare("SELECT id FROM usuario WHERE rol = 'admin'").get()) {
        throw new Error('Ya existe una cuenta administradora. No se modificó.');
    }
    const datos = await validarDatos({
        nombre: process.env.ADMIN_NOMBRE,
        usuario: process.env.ADMIN_USUARIO,
        correo: process.env.ADMIN_CORREO,
        carreraId: Number(process.env.ADMIN_CARRERA_ID || 1)
    });
    const contrasena = process.env.ADMIN_PASSWORD;
    validarContrasena(contrasena);
    await db.transaccion(async () => {
        const persona = await usuarioRepo.crear({ ...datos, fotoUrl: null, contrasena: protegerContrasena(contrasena) });
        await db.prepare("UPDATE usuario SET rol = 'admin' WHERE id = ?").run(persona.id);
        console.log('Cuenta administradora creada: ' + persona.usuario);
    });
}
catch (error) {
    console.error(error instanceof Error ? error.message : 'No se pudo crear la cuenta administradora.');
    process.exitCode = 1;
}
finally {
    await db.close();
}
