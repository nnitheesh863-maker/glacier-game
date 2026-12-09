import { Router } from 'express';
import { PlayerController, registerPlayerSchema } from '../controllers/playerController.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

/** Player registration and profile summary routes. */
router.post('/register', validateBody(registerPlayerSchema), PlayerController.register);
router.get('/:playerId', PlayerController.getProfile);

export default router;
