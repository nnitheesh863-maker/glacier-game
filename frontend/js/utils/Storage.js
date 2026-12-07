const STORAGE_KEY = 'crevasse_bridge_save_v1';

const DEFAULT_DATA = {
  profile: {
    playerId: '',
    displayName: 'Guest Climber',
    token: '',
  },
  settings: {
    musicVolume: 0.55,
    sfxVolume: 0.75,
    muted: false,
    reducedMotion: false,
    highGraphics: true,
    showTouchControls: 'auto',
  },
  progress: {
    unlockedLevel: 1,
    totalScore: 0,
    levels: {
      // levelId: { completed, bestScore, stars, bestTime, perfectFlashes, deaths }
    },
    stats: {
      totalFlashes: 0,
      perfectFlashes: 0,
      totalDeaths: 0,
      totalPlayTime: 0,
    },
  },
  profilesByName: {},
};

function generateClientId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `cb_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `cb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Safe localStorage persistence wrapper with fallback defaults.
 */
export class Storage {
  /** Load persisted profile, settings, and level progress. */
  static load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = structuredClone(DEFAULT_DATA);
        fresh.profile.playerId = generateClientId();
        Storage.save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const merged = {
        profile: { ...DEFAULT_DATA.profile, ...(parsed.profile || {}) },
        settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
        progress: {
          ...DEFAULT_DATA.progress,
          ...(parsed.progress || {}),
          levels: { ...(parsed.progress?.levels || {}) },
          stats: { ...DEFAULT_DATA.progress.stats, ...(parsed.progress?.stats || {}) },
        },
        profilesByName: { ...(parsed.profilesByName || {}) },
      };
      if (!merged.profile.playerId) {
        merged.profile.playerId = generateClientId();
      }
      return merged;
    } catch {
      const fallback = structuredClone(DEFAULT_DATA);
      fallback.profile.playerId = generateClientId();
      return fallback;
    }
  }

  static save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }
}
