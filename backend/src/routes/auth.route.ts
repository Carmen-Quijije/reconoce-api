import { Router } from 'express';
import * as controller from '../controllers/auth.controller.js';
import { verificarSesion, limitarIntentos } from '../middlewares/auth.middleware.js';

const router = Router();
// Expone las rutas de autenticación y limita los intentos repetidos.
router.post('/codigo-registro', limitarIntentos, controller.enviarCodigoRegistro);
router.post('/registrar', limitarIntentos, controller.registrar);
router.post('/login', limitarIntentos, controller.iniciarSesion);
router.post('/logout', verificarSesion, controller.cerrarSesion);
router.post('/recuperar-contrasena', limitarIntentos, controller.recuperarContrasena);
router.post('/restablecer-contrasena', limitarIntentos, controller.restablecerContrasena);

export default router;
