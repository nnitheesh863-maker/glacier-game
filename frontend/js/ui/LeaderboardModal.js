export class LeaderboardModal {
  static renderWelcomePopup(container, { saveManager, onDone }) {
    container.innerHTML = `
      <section class="panel-modal panel-modal--compact panel-modal--victory panel-enter" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <div class="panel-header">
          <div>
            <span class="hero-tech-pill" style="margin-bottom:6px;display:inline-block">EXPEDITION CHECK-IN</span>
            <h2 id="welcome-title" class="panel-title">Enter Your Climber Name</h2>
            <p class="panel-subtitle">Your name and real-time scores will be saved and displayed on the Live Leaderboard.</p>
          </div>
        </div>

        <form id="welcome-form" class="settings-list">
          <label class="setting-info">
            <span class="setting-name" style="margin-bottom:6px">Climber Name</span>
            <input
              id="welcome-name-input"
              class="text-input"
              type="text"
              maxlength="24"
              required
              placeholder="Type your name (e.g. Nitheesh)..."
            />
          </label>
          <div class="panel-actions">
            <button id="welcome-guest-btn" class="btn" type="button">Continue as Guest</button>
            <button class="btn btn--primary" type="submit">Save Name & Continue</button>
          </div>
        </form>
      </section>
    `;

    const input = container.querySelector('#welcome-name-input');
    container.querySelector('#welcome-guest-btn').addEventListener('click', () => {
      onDone();
    });
    container.querySelector('#welcome-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      await saveManager.selectOrCreateClimber(name, false);
      onDone();
    });
    input.focus();
  }

  static async renderLeaderboard(container, { saveManager, onBack }) {
    let selectedLevel = 'all';
    let unsubSynced = null;
    let unsubLive = null;
    const myProfile = saveManager.getProfile();

    const cleanup = () => {
      unsubSynced?.();
      unsubLive?.();
      unsubSynced = null;
      unsubLive = null;
    };

    const draw = async () => {
      const conn = saveManager.connectionState;
      const sourceLabel = !conn.online
        ? 'Offline Local Cache'
        : conn.storageMode === 'mongodb'
          ? 'MongoDB Atlas (Live)'
          : 'Live Server Store (Synced)';

      container.innerHTML = `
        <section class="panel-modal panel-enter">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Live Expedition Leaderboard</h2>
              <p class="panel-subtitle">
                Source: <strong style="color:var(--ice-cyan)">${sourceLabel}</strong> ·
                <span id="lb-count-label">Fetching live entries...</span>
              </p>
            </div>
            <button id="lb-back" class="btn" type="button">Close</button>
          </div>

          <div class="lb-controls">
            <button class="btn-chip ${selectedLevel === 'all' ? 'btn-chip--accent' : ''}" data-lvl="all" type="button">Overall</button>
            ${[1, 2, 3, 4, 5].map((id) => `
              <button class="btn-chip ${selectedLevel === String(id) ? 'btn-chip--accent' : ''}" data-lvl="${id}" type="button">
                Level 0${id}
              </button>
            `).join('')}
          </div>

          <div id="lb-body">
            <p class="panel-subtitle">Loading real-time rankings...</p>
          </div>
        </section>
      `;

      container.querySelector('#lb-back').addEventListener('click', () => {
        cleanup();
        onBack();
      });
      container.querySelectorAll('[data-lvl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedLevel = btn.dataset.lvl;
          draw();
        });
      });

      const res = await saveManager.fetchLeaderboard(selectedLevel);
      const body = container.querySelector('#lb-body');
      const countEl = container.querySelector('#lb-count-label');
      if (!body) return;
      if (countEl) {
        countEl.textContent = `${res.entries.length} climber${res.entries.length === 1 ? '' : 's'} recorded`;
      }

      if (!res.entries.length) {
        body.innerHTML = `<p class="panel-subtitle">No recorded runs yet for this stage. Complete a level to claim #1!</p>`;
        return;
      }

      body.innerHTML = `
        <table class="lb-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Climber</th>
              <th>Status</th>
              <th>Score</th>
              <th>Stars</th>
              <th>${selectedLevel === 'all' ? 'Cleared' : 'Time'}</th>
              <th>Perfects</th>
            </tr>
          </thead>
          <tbody>
            ${res.entries.map((row, idx) => {
              const isMe =
                (row.playerId && row.playerId === myProfile.playerId) ||
                (!row.playerId && row.displayName === myProfile.displayName);
              const statusText = row.status || (selectedLevel === 'all' ? 'Active' : 'Cleared');
              const statusColor = statusText === 'Summit Cleared' || statusText === 'Cleared'
                ? 'var(--aurora-teal)'
                : statusText === 'In Progress'
                  ? 'var(--ice-cyan)'
                  : 'var(--hazard-amber)';
              return `
                <tr style="${isMe ? 'background: rgba(41, 201, 181, 0.14);' : ''}">
                  <td class="lb-rank">${String(idx + 1).padStart(2, '0')}</td>
                  <td>
                    ${escapeHtml(row.displayName || 'Climber')}
                    ${isMe ? '<span class="hud-chip" style="margin-left:6px">You</span>' : ''}
                  </td>
                  <td><span style="color:${statusColor};font-weight:600;font-size:0.82rem">${escapeHtml(statusText)}</span></td>
                  <td class="hud-mono">${Number(row.score ?? row.totalScore ?? 0).toLocaleString()}</td>
                  <td class="stars-row">${row.stars ? '★'.repeat(Math.min(15, row.stars)) : '—'}</td>
                  <td>${selectedLevel === 'all' ? `${row.completedCount ?? 0}/5` : (row.completionTime ? `${Number(row.completionTime).toFixed(1)}s` : '—')}</td>
                  <td class="hud-mono">${row.perfectFlashes ?? 0}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    };

    if (saveManager.eventBus) {
      unsubSynced = saveManager.eventBus.on('backend:synced', () => draw());
      unsubLive = saveManager.eventBus.on('leaderboard:liveUpdate', () => draw());
    }

    await draw();
  }

  static renderProfileModal(container, { saveManager, onBack }) {
    const profile = saveManager.getProfile();

    container.innerHTML = `
      <section class="panel-modal panel-modal--compact panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Climber Identity</h2>
            <p class="panel-subtitle">Enter your name so your runs appear on the live leaderboard.</p>
          </div>
          <button id="prof-close" class="btn" type="button">Close</button>
        </div>

        <form id="prof-form" class="settings-list">
          <label class="setting-info">
            <span class="setting-name" style="margin-bottom:6px">Climber Name / Callsign</span>
            <input id="prof-name-input" class="text-input" type="text" maxlength="24" required value="${escapeHtml(profile.displayName)}" />
          </label>
          <p class="setting-hint">Climber ID: <span class="hud-mono">${escapeHtml(profile.playerId)}</span></p>
          <div class="panel-actions">
            <button id="prof-new-btn" class="btn btn--violet" type="button" title="Start a fresh expedition under this new name">Start as New Climber</button>
            <button class="btn btn--primary" type="submit">Update Current Name</button>
          </div>
        </form>
      </section>
    `;

    container.querySelector('#prof-close').addEventListener('click', onBack);
    container.querySelector('#prof-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = container.querySelector('#prof-name-input').value;
      await saveManager.setDisplayName(val);
      onBack();
    });
    container.querySelector('#prof-new-btn').addEventListener('click', async () => {
      const val = container.querySelector('#prof-name-input').value;
      await saveManager.switchNewClimber(val);
      onBack();
    });
    container.querySelector('#prof-name-input').focus();
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
