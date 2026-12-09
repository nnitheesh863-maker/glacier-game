import { getDatabase, memoryStore, persistMemoryStore } from '../config/database.js';

/**
 * Persistence helpers for verified stage run scores and leaderboard queries.
 */
export class ScoreModel {
  static async create(entry) {
    const doc = {
      ...entry,
      createdAt: new Date(),
    };
    const { mode, db } = await getDatabase();

    if (mode === 'mongodb' && db) {
      await db.collection('scores').insertOne(doc);
      return doc;
    }

    memoryStore.scores.push(doc);
    persistMemoryStore();
    return doc;
  }

  static async updateDisplayName(playerId, displayName) {
    const cleanName = String(displayName);
    const { mode, db } = await getDatabase();
    if (mode === 'mongodb' && db) {
      await db.collection('scores').updateMany(
        { playerId: String(playerId) },
        { $set: { displayName: cleanName } }
      );
      return;
    }
    for (const s of memoryStore.scores) {
      if (s.playerId === playerId) {
        s.displayName = cleanName;
      }
    }
    persistMemoryStore();
  }

  static async getTopByLevel(levelId, limit = 12) {
    const lvl = Number(levelId);
    const { mode, db } = await getDatabase();

    if (mode === 'mongodb' && db) {
      return db
        .collection('scores')
        .aggregate([
          { $match: { levelId: lvl } },
          { $sort: { score: -1, completionTime: 1 } },
          {
            $group: {
              _id: '$playerId',
              playerId: { $first: '$playerId' },
              displayName: { $first: '$displayName' },
              score: { $first: '$score' },
              stars: { $first: '$stars' },
              completionTime: { $first: '$completionTime' },
              perfectFlashes: { $first: '$perfectFlashes' },
              deaths: { $first: '$deaths' },
              createdAt: { $first: '$createdAt' },
            },
          },
          { $sort: { score: -1, completionTime: 1 } },
          { $limit: limit },
        ])
        .toArray();
    }

    const bestByPlayer = new Map();
    for (const s of memoryStore.scores) {
      if (s.levelId !== lvl) continue;
      const cur = bestByPlayer.get(s.playerId);
      if (!cur || s.score > cur.score || (s.score === cur.score && s.completionTime < cur.completionTime)) {
        bestByPlayer.set(s.playerId, s);
      }
    }

    return [...bestByPlayer.values()]
      .sort((a, b) => b.score - a.score || a.completionTime - b.completionTime)
      .slice(0, limit);
  }
}
