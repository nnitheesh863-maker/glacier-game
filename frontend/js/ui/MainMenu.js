export class MainMenu {
  static render(container, { progress, connectionState, onStart, onLevelSelect, onHowToPlay, onSettings }) {
    const completedCount = Object.values(progress.levels || {}).filter((l) => l.completed).length;
    const totalStars = Object.values(progress.levels || {}).reduce((sum, l) => sum + (l.stars || 0), 0);
    const nextLevel = Math.min(5, progress.unlockedLevel || 1);

    container.innerHTML = `
      <section class="main-menu-layout panel-enter">
        <div class="hero-brand">
          <span class="hero-tagline">One flash. One frozen moment. One chance to cross.</span>
          <div>
            <h1 class="hero-title">CREVASSE BRIDGE</h1>
            <p class="hero-subtitle">THE LAST FLASH</p>
          </div>
          <p class="hero-desc">
            Navigate treacherous glacial chasms using mechanical stroboscopes. Observe gear rotation,
            wait for rotating searchlights, outsmart shearing snow cornices, and lock temporary bridges
            across the abyss before the moment slips away.
          </p>
          <div class="hero-actions">
            <button id="mm-start" class="btn btn--primary" type="button">
              ${completedCount > 0 ? `Continue — Level ${String(nextLevel).padStart(2, '0')}` : 'Start Expedition'}
            </button>
            <button id="mm-levels" class="btn btn--violet" type="button">Level Select</button>
            <button id="mm-guide" class="btn" type="button">How to Play</button>
            <button id="mm-settings" class="btn" type="button">Settings</button>
          </div>
        </div>

        <aside class="menu-side-card">
          <h2 class="side-card-title">Expedition Log</h2>
          <div class="stat-grid">
            <div class="stat-tile">
              <span class="stat-tile-label">Total Score</span>
              <span class="stat-tile-value">${(progress.totalScore || 0).toLocaleString()}</span>
            </div>
            <div class="stat-tile">
              <span class="stat-tile-label">Levels Cleared</span>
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
          <p class="panel-subtitle">
            ${connectionState.online
              ? `Live Relay Active (${connectionState.storageMode === 'mongodb' ? 'MongoDB Atlas' : 'Server Memory'}) · ${connectionState.activeClimbers} climber(s) online`
              : 'Offline Expedition Mode — Progress safely cached on this device'}
          </p>
        </aside>
      </section>
    `;

    const startBtn = container.querySelector('#mm-start');
    startBtn.addEventListener('click', () => onStart(nextLevel));
    container.querySelector('#mm-levels').addEventListener('click', onLevelSelect);
    container.querySelector('#mm-guide').addEventListener('click', onHowToPlay);
    container.querySelector('#mm-settings').addEventListener('click', onSettings);
    startBtn.focus();
  }
}
