import { Router } from 'express';
import { SessionController, startSessionSchema, updateSessionSchema } from '../controllers/sessionController.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

router.post('/start', validateBody(startSessionSchema), SessionController.start);
router.patch('/:sessionId', validateBody(updateSessionSchema), SessionController.update);

export default router;
