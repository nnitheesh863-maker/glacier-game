import { PlayerModel } from '../models/Player.js';
import { ScoreModel } from '../models/Score.js';

export class LeaderboardService {
  static async getOverall(limit = 12) {
    const rows = await PlayerModel.getTopOverall(limit);
    return rows.map((r) => ({
      playerId: r.playerId,
      displayName: r.displayName,
      score: r.totalScore,
      totalScore: r.totalScore,
      stars: r.stars,
      completedCount: Array.isArray(r.completedLevels) ? r.completedLevels.length : (r.completedCount || 0),
    }));
  }

  static async getByLevel(levelId, limit = 12) {
    return ScoreModel.getTopByLevel(levelId, limit);
  }
}
