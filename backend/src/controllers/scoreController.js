import { z } from 'zod';
import { ScoreService } from '../services/scoreService.js';
import { sendSuccess } from '../utils/response.js';

export const submitScoreSchema = z.object({
  playerId: z.string().min(3).max(64),
  displayName: z.string().trim().min(1).max(24),
  levelId: z.number().int().min(1).max(5),
  score: z.number().int().min(0).max(20000),
  completionTime: z.number().positive().max(3600),
  perfectFlashes: z.number().int().min(0).max(200),
  deaths: z.number().int().min(0).max(200),
  stars: z.number().int().min(1).max(3),
});

/**
 * HTTP handler validating and persisting completed level score submissions.
 */
export class ScoreController {
  static async submit(req, res, next) {
    try {
      const io = req.app.get('io');
      const result = await ScoreService.submitScore(req.body, io);
      return sendSuccess(res, result, 201);
    } catch (err) {
      return next(err);
    }
  }
}
