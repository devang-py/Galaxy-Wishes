import { Router } from 'express';
import { starController } from '../controllers/starController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', starController.listPublic);
router.get('/mine', requireAuth, starController.listMine);
router.get('/:id/edit', requireAuth, starController.getForEdit);
router.post('/', requireAuth, starController.create);
router.put('/:id', requireAuth, starController.update);
router.delete('/:id', requireAuth, starController.remove);

export default router;
