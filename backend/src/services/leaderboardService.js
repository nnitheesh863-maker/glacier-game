import { PlayerModel } from '../models/Player.js';
import { ScoreModel } from '../models/Score.js';

/**
 * Builds ranked overall and per-level leaderboard projections with real player statuses.
 */
export class LeaderboardService {
  static async getOverall(limit = 12) {
    const rows = await PlayerModel.getTopOverall(limit);
    return rows.map((r) => {
      const completedCount = Array.isArray(r.completedLevels)
        ? r.completedLevels.length
        : (r.completedCount || 0);
      const status = completedCount >= 5
        ? 'Summit Cleared'
        : completedCount > 0
          ? 'In Progress'
          : 'Exploring';

      return {
        playerId: r.playerId,
        displayName: r.displayName,
        score: r.totalScore,
        totalScore: r.totalScore,
        stars: r.stars || 0,
        completedCount,
        perfectFlashes: r.stats?.perfectFlashes ?? r.perfectFlashes ?? 0,
        deaths: r.stats?.totalDeaths ?? r.deaths ?? 0,
        status,
        updatedAt: r.updatedAt,
      };
    });
  }

  static async getByLevel(levelId, limit = 12) {
    const rows = await ScoreModel.getTopByLevel(levelId, limit);
    return rows.map((r) => ({
      playerId: r.playerId || r._id,
      displayName: r.displayName,
      score: r.score,
      stars: r.stars || 0,
      completionTime: r.completionTime,
      perfectFlashes: r.perfectFlashes || 0,
      deaths: r.deaths || 0,
      status: 'Cleared',
      createdAt: r.createdAt,
    }));
  }
}
