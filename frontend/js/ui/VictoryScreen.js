export class VictoryScreen {
  static render(container, {
    levelConfig,
    result,
    isFinalVictory,
    connectionOnline,
    onNextLevel,
    onReplay,
    onLeaderboard,
    onMainMenu,
  }) {
    const starsStr = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);

    container.innerHTML = `
      <section class="panel-modal panel-modal--compact panel-modal--victory panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">${isFinalVictory ? 'Summit Sanctuary Reached!' : 'Sanctuary Reached'}</h2>
            <p class="panel-subtitle">Level ${String(levelConfig.id).padStart(2, '0')} — ${levelConfig.title}</p>
          </div>
          <span class="stars-row" style="font-size:1.45rem">${starsStr}</span>
        </div>

        <div class="summary-metrics">
          <div class="stat-tile">
            <span class="stat-tile-label">Final Score</span>
            <span class="stat-tile-value">${result.score.toLocaleString()}</span>
          </div>
          <div class="stat-tile">
            <span class="stat-tile-label">Time</span>
            <span class="stat-tile-value">${result.completionTime.toFixed(1)}s</span>
          </div>
          <div class="stat-tile">
            <span class="stat-tile-label">Perfect Flashes</span>
            <span class="stat-tile-value">${result.perfectFlashes}</span>
          </div>
          <div class="stat-tile">
            <span class="stat-tile-label">Falls / Deaths</span>
            <span class="stat-tile-value">${result.deaths}</span>
          </div>
        </div>

        <p class="panel-subtitle">
          ${connectionOnline
            ? 'Score verified & synced to live Expedition Leaderboard.'
            : 'Saved locally — will sync automatically when backend relay is active.'}
        </p>

        <div class="panel-actions">
          <button id="vs-replay" class="btn" type="button">Replay</button>
          <button id="vs-lb" class="btn btn--violet" type="button">Leaderboard</button>
          <button id="vs-menu" class="btn" type="button">Main Menu</button>
          ${!isFinalVictory ? '<button id="vs-next" class="btn btn--primary" type="button">Next Level</button>' : ''}
        </div>
      </section>
    `;

    container.querySelector('#vs-replay').addEventListener('click', onReplay);
    container.querySelector('#vs-lb').addEventListener('click', onLeaderboard);
    container.querySelector('#vs-menu').addEventListener('click', onMainMenu);
    const nextBtn = container.querySelector('#vs-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', onNextLevel);
      nextBtn.focus();
    } else {
      container.querySelector('#vs-lb').focus();
    }
  }
}
