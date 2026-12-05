import { Router } from 'express';
import { ScoreController, submitScoreSchema } from '../controllers/scoreController.js';
import { validateBody } from '../middleware/validationMiddleware.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/', optionalAuth, validateBody(submitScoreSchema), ScoreController.submit);

export default router;
