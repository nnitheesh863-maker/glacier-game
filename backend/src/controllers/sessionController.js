import { z } from 'zod';
import { GameSessionModel } from '../models/GameSession.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../middleware/errorMiddleware.js';

export const startSessionSchema = z.object({
  playerId: z.string().min(3).max(64),
  levelId: z.number().int().min(1).max(5),
});

export const updateSessionSchema = z.object({
  status: z.enum(['ACTIVE', 'COMPLETED', 'FAILED', 'ABANDONED']),
  flashesTriggered: z.number().int().min(0).optional(),
});

/**
 * HTTP handlers managing active expedition session lifecycle events.
 */
export class SessionController {
  static async start(req, res, next) {
    try {
      const session = await GameSessionModel.create(req.body);
      return sendSuccess(res, { session }, 201);
    } catch (err) {
      return next(err);
    }
  }

  static async update(req, res, next) {
    try {
      const { sessionId } = req.params;
      const updated = await GameSessionModel.updateStatus(sessionId, req.body.status, {
        ...(typeof req.body.flashesTriggered === 'number'
          ? { flashesTriggered: req.body.flashesTriggered }
          : {}),
      });
      if (!updated) {
        return next(new AppError('Game session not found', 404));
      }
      return sendSuccess(res, { session: updated });
    } catch (err) {
      return next(err);
    }
  }
}
