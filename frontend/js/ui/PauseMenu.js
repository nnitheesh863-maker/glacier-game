export class PauseMenu {
  static render(container, { levelTitle, onResume, onRestart, onSettings, onMainMenu }) {
    container.innerHTML = `
      <section class="panel-modal panel-modal--compact panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Expedition Paused</h2>
            <p class="panel-subtitle">${levelTitle}</p>
          </div>
        </div>
        <div class="settings-list">
          <button id="pm-resume" class="btn btn--primary" type="button">Resume</button>
          <button id="pm-restart" class="btn" type="button">Restart Level</button>
          <button id="pm-settings" class="btn" type="button">Settings</button>
          <button id="pm-menu" class="btn btn--danger" type="button">Return to Main Menu</button>
        </div>
      </section>
    `;

    const resumeBtn = container.querySelector('#pm-resume');
    resumeBtn.addEventListener('click', onResume);
    container.querySelector('#pm-restart').addEventListener('click', onRestart);
    container.querySelector('#pm-settings').addEventListener('click', onSettings);
    container.querySelector('#pm-menu').addEventListener('click', onMainMenu);
    resumeBtn.focus();
  }
}
