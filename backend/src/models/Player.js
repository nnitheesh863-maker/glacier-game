import { getDatabase, memoryStore, persistMemoryStore } from '../config/database.js';

/**
 * Persistence helpers for climber profiles and aggregate expedition statistics.
 */
export class PlayerModel {
  static async upsert({ playerId, displayName }) {
    const now = new Date();
    const { mode, db } = await getDatabase();

    if (mode === 'mongodb' && db) {
      const col = db.collection('players');
      return col.findOneAndUpdate(
        { playerId: String(playerId) },
        {
          $set: { displayName: String(displayName), updatedAt: now },
          $setOnInsert: {
            playerId: String(playerId),
            totalScore: 0,
            completedLevels: [],
            stars: 0,
            stats: { totalFlashes: 0, perfectFlashes: 0, totalDeaths: 0, totalPlayTime: 0 },
            createdAt: now,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    }

    const existing = memoryStore.players.get(playerId);
    const doc = existing
      ? { ...existing, displayName, updatedAt: now }
      : {
          playerId,
          displayName,
          totalScore: 0,
          completedLevels: [],
          stars: 0,
          stats: { totalFlashes: 0, perfectFlashes: 0, totalDeaths: 0, totalPlayTime: 0 },
          createdAt: now,
          updatedAt: now,
        };
    memoryStore.players.set(playerId, doc);
    persistMemoryStore();
    return doc;
  }

  static async findById(playerId) {
    const { mode, db } = await getDatabase();
    if (mode === 'mongodb' && db) {
      return db.collection('players').findOne({ playerId: String(playerId) });
    }
    return memoryStore.players.get(playerId) || null;
  }

  static async updateAggregate(playerId, { totalScore, completedLevels, stars, perfectFlashes, totalDeaths, totalPlayTime }) {
    const now = new Date();
    const { mode, db } = await getDatabase();

    if (mode === 'mongodb' && db) {
      return db.collection('players').findOneAndUpdate(
        { playerId: String(playerId) },
        {
          $set: {
            totalScore,
            completedLevels,
            stars,
            'stats.perfectFlashes': perfectFlashes,
            'stats.totalDeaths': totalDeaths,
            'stats.totalPlayTime': totalPlayTime,
            updatedAt: now,
          },
        },
        { returnDocument: 'after' }
      );
    }

    const existing = memoryStore.players.get(playerId);
    if (!existing) return null;
    existing.totalScore = totalScore;
    existing.completedLevels = completedLevels;
    existing.stars = stars;
    existing.stats.perfectFlashes = perfectFlashes;
    existing.stats.totalDeaths = totalDeaths;
    existing.stats.totalPlayTime = totalPlayTime;
    existing.updatedAt = now;
    persistMemoryStore();
    return existing;
  }

  static async getTopOverall(limit = 12) {
    const { mode, db } = await getDatabase();
    if (mode === 'mongodb' && db) {
      return db
        .collection('players')
        .find({})
        .project({
          _id: 0,
          playerId: 1,
          displayName: 1,
          totalScore: 1,
          completedLevels: 1,
          stars: 1,
          stats: 1,
          updatedAt: 1,
        })
        .sort({ totalScore: -1, stars: -1, updatedAt: -1 })
        .limit(limit)
        .toArray();
    }

    return [...memoryStore.players.values()]
      .sort((a, b) => b.totalScore - a.totalScore || b.stars - a.stars || new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, limit)
      .map((p) => ({
        playerId: p.playerId,
        displayName: p.displayName,
        totalScore: p.totalScore,
        score: p.totalScore,
        completedCount: p.completedLevels.length,
        stars: p.stars,
        perfectFlashes: p.stats?.perfectFlashes || 0,
        deaths: p.stats?.totalDeaths || 0,
        updatedAt: p.updatedAt,
      }));
  }
}
