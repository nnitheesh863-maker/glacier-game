import { LEVELS_LIST } from '../levels/levelConfig.js';

export class MainMenu {
  static render(container, { progress, connectionState, onStart, onLevelSelect, onHowToPlay, onSettings }) {
    const completedCount = Object.values(progress.levels || {}).filter((l) => l.completed).length;
    const totalStars = Object.values(progress.levels || {}).reduce((sum, l) => sum + (l.stars || 0), 0);
    const unlocked = progress.unlockedLevel || 1;
    const nextLevel = Math.min(5, unlocked);

    const stagePills = LEVELS_LIST.map((lvl) => {
      const saved = progress.levels?.[String(lvl.id)];
      const locked = lvl.id > unlocked;
      const active = lvl.id === nextLevel;
      const stars = saved?.stars || 0;
      return `
        <button
          class="stage-pill ${active ? 'stage-pill--active' : ''} ${locked ? 'stage-pill--locked' : ''}"
          data-stage-id="${lvl.id}"
          type="button"
          ${locked ? 'disabled' : ''}
          title="${lvl.title} (${lvl.difficulty})"
        >
          <span class="stage-pill-num">${String(lvl.id).padStart(2, '0')}</span>
          <span class="stage-pill-title">${lvl.title}</span>
          <span class="stage-pill-meta">${locked ? '🔒' : saved?.completed ? `${'★'.repeat(stars)}` : lvl.difficulty}</span>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <section class="main-menu-layout main-menu-layout--showcase panel-enter">
        <div class="hero-glass-panel">
          <div class="hero-badges-row">
            <span class="hero-tagline">One flash. One frozen moment. One chance to cross.</span>
            <span class="hero-tech-pill">3D HDR WebGL</span>
          </div>

          <div class="hero-heading-group">
            <h1 class="hero-title">CREVASSE BRIDGE</h1>
            <p class="hero-subtitle">THE LAST FLASH</p>
          </div>

          <p class="hero-desc">
            Command mechanical stroboscopes along sheer glacial precipices. Read spinning clockwork
            gears, wait for sweeping spotlight cones, survive shearing snow cornices, and lock
            suspension bridges before the frozen moment vanishes.
          </p>

          <div class="hero-feature-chips">
            <span class="feature-chip">⚡ Stroboscope Timing</span>
            <span class="feature-chip">🔦 Dynamic Spotlights</span>
            <span class="feature-chip">❄️ 5 Alpine Stages</span>
          </div>

          <div class="hero-actions">
            <button id="mm-start" class="btn btn--primary btn--hero" type="button">
              ${completedCount > 0 ? `Continue — Level ${String(nextLevel).padStart(2, '0')}` : 'Start Expedition'}
            </button>
            <button id="mm-levels" class="btn btn--violet" type="button">All 5 Stages</button>
            <button id="mm-guide" class="btn" type="button">How to Play</button>
            <button id="mm-settings" class="btn" type="button">Settings</button>
          </div>

          <div class="stage-strip" aria-label="Quick stage launch">
            ${stagePills}
          </div>
        </div>

        <aside class="menu-side-card menu-side-card--docked">
          <div class="side-card-head">
            <h2 class="side-card-title">Expedition Telemetry</h2>
            <span class="side-card-badge">${connectionState.online ? 'Live Sync' : 'Local Save'}</span>
          </div>
          <div class="stat-grid stat-grid--compact">
            <div class="stat-tile">
              <span class="stat-tile-label">Total Score</span>
              <span class="stat-tile-value">${(progress.totalScore || 0).toLocaleString()}</span>
            </div>
            <div class="stat-tile">
              <span class="stat-tile-label">Stages Cleared</span>
              <span class="stat-tile-value">${completedCount} / 5</span>
            </div>
            <div class="stat-tile">
              <span class="stat-tile-label">Stars Earned</span>
              <span class="stat-tile-value">${totalStars} / 15 ★</span>
            </div>
            <div class="stat-tile">
              <span class="stat-tile-label">Perfect Flashes</span>
              <span class="stat-tile-value">${progress.stats?.perfectFlashes || 0}</span>
            </div>
          </div>
        </aside>
      </section>
    `;

    const startBtn = container.querySelector('#mm-start');
    startBtn.addEventListener('click', () => onStart(nextLevel));
    container.querySelector('#mm-levels').addEventListener('click', onLevelSelect);
    container.querySelector('#mm-guide').addEventListener('click', onHowToPlay);
    container.querySelector('#mm-settings').addEventListener('click', onSettings);

    container.querySelectorAll('.stage-pill:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => onStart(Number(btn.dataset.stageId)));
    });

    startBtn.focus();
  }
}
