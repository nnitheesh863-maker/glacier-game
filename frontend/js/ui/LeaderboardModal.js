export class LeaderboardModal {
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
      container.innerHTML = `
        <section class="panel-modal panel-enter">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Live Expedition Leaderboard</h2>
              <p class="panel-subtitle">Real-time scores synchronized via Express API, MongoDB & Socket.IO</p>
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
            <p class="panel-subtitle">Loading rankings...</p>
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
      if (!body) return;

      if (!res.entries.length) {
        body.innerHTML = `<p class="panel-subtitle">No recorded runs yet for this category. Complete a level to claim #1!</p>`;
        return;
      }

      body.innerHTML = `
        <table class="lb-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Climber</th>
              <th>Score</th>
              <th>Stars</th>
              <th>${selectedLevel === 'all' ? 'Cleared' : 'Time'}</th>
            </tr>
          </thead>
          <tbody>
            ${res.entries.map((row, idx) => {
              const isMe =
                (row.playerId && row.playerId === myProfile.playerId) ||
                (!row.playerId && row.displayName === myProfile.displayName);
              return `
                <tr style="${isMe ? 'background: rgba(41, 201, 181, 0.14);' : ''}">
                  <td class="lb-rank">${String(idx + 1).padStart(2, '0')}</td>
                  <td>
                    ${escapeHtml(row.displayName || 'Climber')}
                    ${isMe ? '<span class="hud-chip" style="margin-left:6px">You</span>' : ''}
                  </td>
                  <td class="hud-mono">${Number(row.score ?? row.totalScore ?? 0).toLocaleString()}</td>
                  <td class="stars-row">${'★'.repeat(Math.min(15, row.stars || 0))}</td>
                  <td>${selectedLevel === 'all' ? `${row.completedCount ?? '-'}/5` : (row.completionTime ? `${Number(row.completionTime).toFixed(1)}s` : '-')}</td>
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
