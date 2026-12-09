import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient, ServerApiVersion } from 'mongodb';
import { env } from './environment.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '../../data/store.json');

const SERVERLESS_POOL_SIZE = 5;
const MAX_IDLE_TIME_MS = 30_000;

let clientPromise = null;
let cachedDb = null;
let indexesEnsured = false;

/**
 * In-memory fallback store used automatically when MONGODB_URI is not configured.
 * Persists to backend/data/store.json in normal runs so leaderboard entries survive restarts.
 */
export const memoryStore = {
  players: new Map(),
  scores: [],
  levelProgress: new Map(),
  sessions: new Map(),
};

const isTestRunner =
  process.env.NODE_ENV === 'test' ||
  process.execArgv.includes('--test') ||
  process.argv.some((a) => a.includes('.test.'));

function loadMemoryStoreFromDisk() {
  if (isTestRunner) return;
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (Array.isArray(raw.players)) {
      memoryStore.players = new Map(raw.players);
    }
    if (Array.isArray(raw.scores)) {
      memoryStore.scores = raw.scores;
    }
    if (Array.isArray(raw.levelProgress)) {
      memoryStore.levelProgress = new Map(raw.levelProgress);
    }
  } catch (err) {
    logger.warn('Could not load local store.json:', err.message);
  }
}

/**
 * Write a snapshot of the in-memory store to disk for local development persistence.
 */
export function persistMemoryStore() {
  if (isTestRunner || env.mongodbUri) return;
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    const snapshot = {
      players: [...memoryStore.players.entries()],
      scores: memoryStore.scores,
      levelProgress: [...memoryStore.levelProgress.entries()],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(snapshot, null, 2), 'utf8');
  } catch {
    // Ignore disk persistence errors on read-only serverless filesystems
  }
}

loadMemoryStoreFromDisk();

export async function getDatabase() {
  if (!env.mongodbUri) {
    return { mode: 'memory', db: null, client: null };
  }

  if (cachedDb) {
    return { mode: 'mongodb', db: cachedDb, client: await clientPromise };
  }

  if (!clientPromise) {
    const client = new MongoClient(env.mongodbUri, {
      maxPoolSize: SERVERLESS_POOL_SIZE,
      minPoolSize: 0,
      maxIdleTimeMS: MAX_IDLE_TIME_MS,
      serverSelectionTimeoutMS: 5000,
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
    });
    clientPromise = client.connect();
  }

  try {
    const client = await clientPromise;
    cachedDb = client.db(env.mongodbDbName);

    if (!indexesEnsured) {
      await ensureIndexes(cachedDb);
      indexesEnsured = true;
    }

    return { mode: 'mongodb', db: cachedDb, client };
  } catch (err) {
    logger.warn('MongoDB Atlas unavailable; falling back to in-memory store:', err.message);
    clientPromise = null;
    cachedDb = null;
    return { mode: 'memory', db: null, client: null };
  }
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection('players').createIndex({ playerId: 1 }, { unique: true, name: 'idx_player_id' }),
    db.collection('players').createIndex({ totalScore: -1 }, { name: 'idx_player_total_score' }),
    db.collection('scores').createIndex({ levelId: 1, score: -1, completionTime: 1 }, { name: 'idx_scores_leaderboard' }),
    db.collection('scores').createIndex({ playerId: 1, levelId: 1 }, { name: 'idx_scores_player_level' }),
    db.collection('level_progress').createIndex({ playerId: 1, levelId: 1 }, { unique: true, name: 'idx_progress_unique' }),
    db.collection('game_sessions').createIndex({ sessionId: 1 }, { unique: true, name: 'idx_session_id' }),
    db.collection('game_sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'idx_session_ttl' }),
  ]);
}

export async function closeDatabase() {
  if (clientPromise) {
    const client = await clientPromise;
    await client.close();
    clientPromise = null;
    cachedDb = null;
    indexesEnsured = false;
  }
}
