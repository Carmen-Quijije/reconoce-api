import { Router } from 'express';
import * as controller from '../controllers/comunidad.controller.js';
import { verificarSesion, verificarAdmin } from '../middlewares/auth.middleware.js';

const router = Router();
// Permite consultar las carreras sin iniciar sesión.
router.get('/carreras', controller.listarCarreras);
// Exige sesión para consultar o modificar datos de la comunidad.
router.use(verificarSesion);
router.get('/usuarios', controller.listarUsuarios);
router.get('/perfil', controller.verPerfil);
router.patch('/perfil', controller.actualizarPerfil);
router.put('/perfil/foto', controller.actualizarFoto);
router.get('/estadisticas', controller.verEstadisticas);
// Reserva la suspensión y eliminación de cuentas para administración.
router.patch('/usuarios/:id/suspension', verificarAdmin, controller.suspenderCuenta);
router.delete('/usuarios/:id', verificarAdmin, controller.eliminarCuenta);

export default router;
