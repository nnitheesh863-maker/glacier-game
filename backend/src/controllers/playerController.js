import { z } from 'zod';
import { PlayerModel } from '../models/Player.js';
import { ScoreModel } from '../models/Score.js';
import { ProgressService } from '../services/progressService.js';
import { signPlayerToken } from '../middleware/authMiddleware.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorMiddleware.js';

export const registerPlayerSchema = z.object({
  playerId: z.string().min(3).max(64),
  displayName: z.string().trim().min(1).max(24),
});

/**
 * HTTP handlers for climber registration, rename propagation, and profile summaries.
 */
export class PlayerController {
  static async register(req, res, next) {
    try {
      const player = await PlayerModel.upsert(req.body);
      await ScoreModel.updateDisplayName(req.body.playerId, req.body.displayName);
      const token = signPlayerToken(player);
      return sendSuccess(res, { player, token }, 200);
    } catch (err) {
      return next(err);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const { playerId } = req.params;
      const summary = await ProgressService.getPlayerSummary(playerId);
      if (!summary.player) {
        return next(new AppError('Player profile not found', 404));
      }
      return sendSuccess(res, summary);
    } catch (err) {
      return next(err);
    }
  }
}
