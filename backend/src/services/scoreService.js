import { PlayerModel } from '../models/Player.js';
import { ScoreModel } from '../models/Score.js';
import { LevelProgressModel } from '../models/LevelProgress.js';
import { AppError } from '../middleware/errorMiddleware.js';

const LEVEL_RULES = {
  1: { maxScore: 8000, minTime: 2 },
  2: { maxScore: 10000, minTime: 3 },
  3: { maxScore: 12000, minTime: 4 },
  4: { maxScore: 15000, minTime: 5 },
  5: { maxScore: 18000, minTime: 6 },
};

/**
 * Validates submitted stage scores against level physics bounds and updates standings.
 */
export class ScoreService {
  static async submitScore(payload, io) {
    const rules = LEVEL_RULES[payload.levelId];
    if (!rules) {
      throw new AppError('Unknown level ID', 400);
    }

    // Server-side sanity validation so impossible client claims are rejected
    if (payload.completionTime < rules.minTime) {
      throw new AppError('Completion time below physical level minimum', 422);
    }
    if (payload.score > rules.maxScore) {
      throw new AppError('Submitted score exceeds theoretical level ceiling', 422);
    }

    await PlayerModel.upsert({
      playerId: payload.playerId,
      displayName: payload.displayName,
    });

    const savedScore = await ScoreModel.create(payload);

    await LevelProgressModel.upsertBest({
      playerId: payload.playerId,
      levelId: payload.levelId,
      score: payload.score,
      stars: payload.stars,
      completionTime: payload.completionTime,
      perfectFlashes: payload.perfectFlashes,
      deaths: payload.deaths,
    });

    const allProgress = await LevelProgressModel.getByPlayer(payload.playerId);
    const totalScore = allProgress.reduce((sum, p) => sum + (p.bestScore || 0), 0);
    const totalStars = allProgress.reduce((sum, p) => sum + (p.stars || 0), 0);
    const perfectFlashes = allProgress.reduce((sum, p) => sum + (p.perfectFlashes || 0), 0);
    const totalDeaths = allProgress.reduce((sum, p) => sum + (p.lastDeaths || 0), 0);
    const totalPlayTime = Number(allProgress.reduce((sum, p) => sum + (p.bestTime || 0), 0).toFixed(2));
    const completedLevels = allProgress.filter((p) => p.completed).map((p) => p.levelId);

    const updatedPlayer = await PlayerModel.updateAggregate(payload.playerId, {
      totalScore,
      completedLevels,
      stars: totalStars,
      perfectFlashes,
      totalDeaths,
      totalPlayTime,
    });

    if (io) {
      io.emit('leaderboard:updated', {
        levelId: payload.levelId,
        playerId: payload.playerId,
        displayName: payload.displayName,
        score: payload.score,
      });
    }

    return {
      scoreEntry: savedScore,
      player: updatedPlayer,
    };
  }
}
