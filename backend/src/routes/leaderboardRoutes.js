import { Router } from 'express';
import { LeaderboardController } from '../controllers/leaderboardController.js';

const router = Router();

/** GET /api/leaderboard and /api/leaderboard/:levelId standings routes. */
router.get('/', LeaderboardController.getOverall);
router.get('/:levelId', LeaderboardController.getByLevel);

export default router;
