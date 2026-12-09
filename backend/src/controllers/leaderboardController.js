import { LeaderboardService } from '../services/leaderboardService.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorMiddleware.js';

/**
 * HTTP handlers serving overall and per-level leaderboard standings.
 */
export class LeaderboardController {
  static async getOverall(req, res, next) {
    try {
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
      const entries = await LeaderboardService.getOverall(limit);
      return sendSuccess(res, { levelId: 'all', entries });
    } catch (err) {
      return next(err);
    }
  }

  static async getByLevel(req, res, next) {
    try {
      const levelId = Number(req.params.levelId);
      if (!Number.isInteger(levelId) || levelId < 1 || levelId > 5) {
        return next(new AppError('Level ID must be between 1 and 5', 400));
      }
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
      const entries = await LeaderboardService.getByLevel(levelId, limit);
      return sendSuccess(res, { levelId, entries });
    } catch (err) {
      return next(err);
    }
  }
}
