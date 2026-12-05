import { Router } from 'express';
import { PlayerController, registerPlayerSchema } from '../controllers/playerController.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

router.post('/register', validateBody(registerPlayerSchema), PlayerController.register);
router.get('/:playerId', PlayerController.getProfile);

export default router;
