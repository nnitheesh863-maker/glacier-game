import { Storage } from '../utils/Storage.js';

/**
 * Coordinates offline localStorage persistence with Express REST APIs & Socket.IO real-time events.
 * The game remains 100% playable offline even when no backend or MongoDB server is running.
 */
export class SaveManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.data = Storage.load();
    this.socket = null;
    this.connectionState = {
      online: false,
      storageMode: 'local', // 'mongodb' | 'memory' | 'local'
      activeClimbers: 1,
    };
    const host = window.location.hostname || 'localhost';
    const isLocalStatic =
      window.location.protocol === 'file:' ||
      (['3000', '5173', '5500', '8080'].includes(window.location.port));
    this.backendOrigin = isLocalStatic ? `http://${host}:3050` : '';
    this.apiBase = `${this.backendOrigin}/api`;
    this._pendingSync = Promise.resolve();
  }

  getProfile() {
    return this.data.profile;
  }

  getSettings() {
    return this.data.settings;
  }

  getProgress() {
    return this.data.progress;
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    Storage.save(this.data);
    this.eventBus.emit('settings:updated', this.data.settings);
  }

  async setDisplayName(displayName) {
    const clean = String(displayName || '').trim().slice(0, 24) || 'Guest Climber';
    this.data.profile.displayName = clean;
    this.data.profilesByName = this.data.profilesByName || {};
    this.data.profilesByName[clean.toLowerCase()] = {
      profile: { ...this.data.profile },
      progress: structuredClone(this.data.progress),
    };
    Storage.save(this.data);
    this.eventBus.emit('profile:updated', this.data.profile);

    try {
      const res = await fetch(`${this.apiBase}/players/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: this.data.profile.playerId,
          displayName: clean,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data?.token) {
          this.data.profile.token = json.data.token;
          Storage.save(this.data);
        }
        await this.syncLocalProgressToBackend();
      }
    } catch {
      // Offline fallback — local profile remains valid
    }
  }

  async selectOrCreateClimber(displayName, forceNew = false) {
    const clean = String(displayName || '').trim().slice(0, 24) || 'Guest Climber';
    const currentName = this.data.profile.displayName;
    if (!forceNew && clean === currentName) {
      await this.setDisplayName(clean);
      return;
    }

    // Save current named profile snapshot before switching
    this.data.profilesByName = this.data.profilesByName || {};
    if (currentName && currentName !== 'Guest Climber') {
      this.data.profilesByName[currentName.toLowerCase()] = {
        profile: { ...this.data.profile },
        progress: structuredClone(this.data.progress),
      };
    }

    // If previous user was Guest Climber and not forcing fresh, claim its progress under this name
    if (!forceNew && currentName === 'Guest Climber' && !this.data.profilesByName[clean.toLowerCase()]) {
      await this.setDisplayName(clean);
      return;
    }

    // Restore existing saved climber by name, or create a brand-new climber profile
    const saved = !forceNew ? this.data.profilesByName[clean.toLowerCase()] : null;
    if (saved) {
      this.data.profile = { ...saved.profile, displayName: clean };
      this.data.progress = structuredClone(saved.progress);
      Storage.save(this.data);
      this.eventBus.emit('profile:updated', this.data.profile);
      this.eventBus.emit('progress:updated', this.data.progress);
      await this.setDisplayName(clean);
      return;
    }

    await this.switchNewClimber(clean);
  }

  async switchNewClimber(displayName) {
    const clean = String(displayName || '').trim().slice(0, 24) || 'New Climber';
    const freshId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `cb_${crypto.randomUUID().slice(0, 12)}`
        : `cb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    this.data.profile = { playerId: freshId, displayName: clean, token: '' };
    this.data.progress = {
      unlockedLevel: 1,
      totalScore: 0,
      levels: {},
      stats: { totalFlashes: 0, perfectFlashes: 0, totalDeaths: 0, totalPlayTime: 0 },
    };
    Storage.save(this.data);
    this.eventBus.emit('profile:updated', this.data.profile);
    this.eventBus.emit('progress:updated', this.data.progress);
    await this.setDisplayName(clean);
  }

  async syncLocalProgressToBackend() {
    const entries = Object.entries(this.data.progress.levels || {});
    for (const [lvlKey, lvl] of entries) {
      if (!lvl?.completed || !lvl.bestScore) continue;
      await this._syncScoreToBackend(Number(lvlKey), {
        score: lvl.bestScore,
        completionTime: Math.max(2, lvl.bestTime || 30),
        perfectFlashes: lvl.perfectFlashes || 0,
        deaths: lvl.deaths || 0,
        stars: lvl.stars || 1,
      });
    }
  }

  recordLevelResult(levelId, result) {
    const key = String(levelId);
    const prev = this.data.progress.levels[key] || {
      completed: false,
      bestScore: 0,
      stars: 0,
      bestTime: null,
      perfectFlashes: 0,
      deaths: 0,
    };

    const updated = {
      completed: true,
      bestScore: Math.max(prev.bestScore, result.score),
      stars: Math.max(prev.stars, result.stars),
      bestTime: prev.bestTime === null ? result.completionTime : Math.min(prev.bestTime, result.completionTime),
      perfectFlashes: Math.max(prev.perfectFlashes, result.perfectFlashes),
      deaths: prev.completed ? Math.min(prev.deaths, result.deaths) : result.deaths,
    };

    this.data.progress.levels[key] = updated;
    if (levelId >= this.data.progress.unlockedLevel && levelId < 5) {
      this.data.progress.unlockedLevel = levelId + 1;
    }

    this.data.progress.totalScore = Object.values(this.data.progress.levels).reduce(
      (sum, lvl) => sum + (lvl.bestScore || 0),
      0
    );
    this.data.progress.stats.totalFlashes += result.perfectFlashes + result.goodFlashes + result.missedFlashes;
    this.data.progress.stats.perfectFlashes += result.perfectFlashes;
    this.data.progress.stats.totalDeaths += result.deaths;
    this.data.progress.stats.totalPlayTime = Number(
      (this.data.progress.stats.totalPlayTime + result.completionTime).toFixed(2)
    );

    this.data.profilesByName = this.data.profilesByName || {};
    this.data.profilesByName[this.data.profile.displayName.toLowerCase()] = {
      profile: { ...this.data.profile },
      progress: structuredClone(this.data.progress),
    };
    Storage.save(this.data);
    this.eventBus.emit('progress:updated', this.data.progress);

    // Awaitable sync so opening Leaderboard immediately after victory includes this run
    this._pendingSync = this._syncScoreToBackend(levelId, result);
  }

  async _syncScoreToBackend(levelId, result) {
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (this.data.profile.token) {
        headers.Authorization = `Bearer ${this.data.profile.token}`;
      }
      const res = await fetch(`${this.apiBase}/scores`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          playerId: this.data.profile.playerId,
          displayName: this.data.profile.displayName,
          levelId,
          score: result.score,
          completionTime: result.completionTime,
          perfectFlashes: result.perfectFlashes,
          deaths: result.deaths,
          stars: result.stars,
        }),
      });
      if (res.ok) {
        this.eventBus.emit('backend:synced', { levelId, score: result.score });
      }
    } catch {
      // Offline — already safely persisted in localStorage
    }
  }

  async fetchLeaderboard(levelId = 'all') {
    await this._pendingSync.catch(() => {});
    try {
      const url = levelId === 'all'
        ? `${this.apiBase}/leaderboard?limit=12`
        : `${this.apiBase}/leaderboard/${levelId}?limit=12`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Leaderboard request failed');
      const json = await res.json();
      return { source: 'server', entries: json.data?.entries || [] };
    } catch {
      // Offline fallback entry from local progress
      const completedCount = Object.values(this.data.progress.levels || {}).filter((l) => l.completed).length;
      const lvl = this.data.progress.levels[String(levelId)];
      return {
        source: 'local',
        entries: [
          {
            playerId: this.data.profile.playerId,
            displayName: this.data.profile.displayName,
            totalScore: this.data.progress.totalScore,
            score: levelId === 'all' ? this.data.progress.totalScore : (lvl?.bestScore || 0),
            stars: levelId === 'all'
              ? Object.values(this.data.progress.levels).reduce((s, l) => s + (l.stars || 0), 0)
              : (lvl?.stars || 0),
            completedCount,
            perfectFlashes: levelId === 'all'
              ? (this.data.progress.stats?.perfectFlashes || 0)
              : (lvl?.perfectFlashes || 0),
            completionTime: levelId === 'all' ? null : (lvl?.bestTime || null),
            status: levelId === 'all'
              ? (completedCount >= 5 ? 'Summit Cleared' : completedCount > 0 ? 'In Progress' : 'Exploring')
              : 'Cleared',
          },
        ].filter((e) => e.score > 0 || levelId === 'all'),
      };
    }
  }

  async connectBackend() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1600);
    try {
      const healthRes = await fetch(`${this.apiBase}/health`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (healthRes.ok) {
        const health = await healthRes.json();
        this.connectionState.online = true;
        this.connectionState.storageMode = health.storage === 'mongodb' ? 'mongodb' : 'memory';
        this.eventBus.emit('connection:updated', this.connectionState);
      }
    } catch {
      clearTimeout(timer);
      this.connectionState.online = false;
      this.connectionState.storageMode = 'local';
      this.eventBus.emit('connection:updated', this.connectionState);
      return;
    }

    // Register player if they already chose a custom callsign (avoids cluttering leaderboard with unplayed Guests)
    if (this.data.profile.displayName && this.data.profile.displayName !== 'Guest Climber') {
      await this.setDisplayName(this.data.profile.displayName);
    }

    // Dynamically load Socket.IO client only when backend is online (avoids 404 on static-only servers)
    if (typeof window.io !== 'function') {
      await new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = `${this.backendOrigin}/socket.io/socket.io.js`;
        script.onload = resolve;
        script.onerror = resolve;
        document.head.appendChild(script);
      });
    }

    // Connect Socket.IO if global client is available
    if (typeof window.io === 'function' && !this.socket) {
      try {
        this.socket = window.io(this.backendOrigin || undefined, {
          reconnectionAttempts: 5,
          timeout: 4000,
        });

        this.socket.on('connect', () => {
          this.socket.emit('player:join', {
            playerId: this.data.profile.playerId,
            displayName: this.data.profile.displayName,
          });
          this.connectionState.online = true;
          this.eventBus.emit('connection:updated', this.connectionState);
        });

        this.socket.on('presence:update', (payload) => {
          this.connectionState.activeClimbers = payload.activeClimbers || 1;
          this.eventBus.emit('connection:updated', this.connectionState);
        });

        this.socket.on('leaderboard:updated', (payload) => {
          this.eventBus.emit('leaderboard:liveUpdate', payload);
        });

        this.socket.on('disconnect', () => {
          this.connectionState.online = false;
          this.eventBus.emit('connection:updated', this.connectionState);
        });
      } catch {
        // Ignore socket fallback issues
      }
    }
  }

  emitLiveEvent(eventName, payload) {
    if (this.socket?.connected) {
      this.socket.emit(eventName, {
        playerId: this.data.profile.playerId,
        displayName: this.data.profile.displayName,
        ...payload,
      });
    }
  }
}
