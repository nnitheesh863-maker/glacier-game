import { Router } from 'express';
import { LeaderboardController } from '../controllers/leaderboardController.js';

const router = Router();

router.get('/', LeaderboardController.getOverall);
router.get('/:levelId', LeaderboardController.getByLevel);

export default router;
