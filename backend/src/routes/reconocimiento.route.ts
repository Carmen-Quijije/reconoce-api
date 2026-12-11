import { Router } from 'express';
import * as controller from '../controllers/reconocimiento.controller.js';
import { verificarSesion } from '../middlewares/auth.middleware.js';

const router = Router();
// Protege todas las operaciones de reconocimientos con una sesión válida.
router.use(verificarSesion);
router.get('/', controller.listar);
router.post('/', controller.crear);
router.patch('/:id', controller.actualizar);
router.delete('/:id', controller.eliminar);
// Permite sumarse, dar Me gusta y valorar una publicación.
router.put('/:id/estrella', controller.actualizarEstrella);
router.put('/:id/me-gusta', controller.actualizarMeGusta);
router.put('/:id/valoracion', controller.actualizarValoracion);

export default router;
