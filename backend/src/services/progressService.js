import { LevelProgressModel } from '../models/LevelProgress.js';
import { PlayerModel } from '../models/Player.js';

export class ProgressService {
  static async getPlayerSummary(playerId) {
    const [player, levels] = await Promise.all([
      PlayerModel.findById(playerId),
      LevelProgressModel.getByPlayer(playerId),
    ]);

    return {
      player,
      levels,
    };
  }
}
