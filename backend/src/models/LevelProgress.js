import { getDatabase, memoryStore, persistMemoryStore } from '../config/database.js';

/**
 * Persistence helpers tracking per-player, per-level personal best records.
 */
export class LevelProgressModel {
  static async upsertBest({ playerId, levelId, score, stars, completionTime, perfectFlashes, deaths }) {
    const now = new Date();
    const lvl = Number(levelId);
    const { mode, db } = await getDatabase();

    if (mode === 'mongodb' && db) {
      const col = db.collection('level_progress');
      const existing = await col.findOne({ playerId: String(playerId), levelId: lvl });
      const nextBestScore = Math.max(existing?.bestScore || 0, score);
      const nextStars = Math.max(existing?.stars || 0, stars);
      const nextBestTime = existing?.bestTime ? Math.min(existing.bestTime, completionTime) : completionTime;

      return col.findOneAndUpdate(
        { playerId: String(playerId), levelId: lvl },
        {
          $set: {
            completed: true,
            bestScore: nextBestScore,
            stars: nextStars,
            bestTime: nextBestTime,
            perfectFlashes: Math.max(existing?.perfectFlashes || 0, perfectFlashes),
            lastDeaths: deaths,
            updatedAt: now,
          },
          $setOnInsert: {
            playerId: String(playerId),
            levelId: lvl,
            createdAt: now,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    }

    const key = `${playerId}:${lvl}`;
    const existing = memoryStore.levelProgress.get(key);
    const doc = {
      playerId,
      levelId: lvl,
      completed: true,
      bestScore: Math.max(existing?.bestScore || 0, score),
      stars: Math.max(existing?.stars || 0, stars),
      bestTime: existing?.bestTime ? Math.min(existing.bestTime, completionTime) : completionTime,
      perfectFlashes: Math.max(existing?.perfectFlashes || 0, perfectFlashes),
      lastDeaths: deaths,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    memoryStore.levelProgress.set(key, doc);
    persistMemoryStore();
    return doc;
  }

  static async getByPlayer(playerId) {
    const { mode, db } = await getDatabase();
    if (mode === 'mongodb' && db) {
      return db
        .collection('level_progress')
        .find({ playerId: String(playerId) })
        .sort({ levelId: 1 })
        .toArray();
    }
    return [...memoryStore.levelProgress.values()]
      .filter((p) => p.playerId === playerId)
      .sort((a, b) => a.levelId - b.levelId);
  }
}
