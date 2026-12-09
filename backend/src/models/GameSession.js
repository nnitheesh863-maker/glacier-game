import { randomUUID } from 'node:crypto';
import { getDatabase, memoryStore } from '../config/database.js';

/**
 * Data access layer for time-bounded climber level attempt sessions.
 */
export class GameSessionModel {
  static async create({ playerId, levelId }) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 4); // 4 hours TTL
    const doc = {
      sessionId: `sess_${randomUUID().slice(0, 14)}`,
      playerId: String(playerId),
      levelId: Number(levelId),
      status: 'ACTIVE',
      flashesTriggered: 0,
      startedAt: now,
      updatedAt: now,
      expiresAt,
    };

    const { mode, db } = await getDatabase();
    if (mode === 'mongodb' && db) {
      await db.collection('game_sessions').insertOne(doc);
      return doc;
    }

    memoryStore.sessions.set(doc.sessionId, doc);
    return doc;
  }

  static async updateStatus(sessionId, status, extra = {}) {
    const now = new Date();
    const { mode, db } = await getDatabase();

    if (mode === 'mongodb' && db) {
      return db.collection('game_sessions').findOneAndUpdate(
        { sessionId: String(sessionId) },
        { $set: { status, ...extra, updatedAt: now } },
        { returnDocument: 'after' }
      );
    }

    const existing = memoryStore.sessions.get(sessionId);
    if (!existing) return null;
    const updated = { ...existing, status, ...extra, updatedAt: now };
    memoryStore.sessions.set(sessionId, updated);
    return updated;
  }
}
