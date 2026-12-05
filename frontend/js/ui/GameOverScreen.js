export class GameOverScreen {
  static render(container, { levelTitle, reason, onRestart, onLevelSelect, onMainMenu }) {
    container.innerHTML = `
      <section class="panel-modal panel-modal--compact panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Expedition Lost</h2>
            <p class="panel-subtitle">${levelTitle}</p>
          </div>
        </div>
        <p style="color: #ffd5d8; font-size: 0.98rem;">
          ${reason || 'Claimed by the glacier abyss.'}
        </p>
        <div class="panel-actions">
          <button id="go-menu" class="btn" type="button">Main Menu</button>
          <button id="go-levels" class="btn" type="button">Level Select</button>
          <button id="go-restart" class="btn btn--primary" type="button">Instant Restart (R)</button>
        </div>
      </section>
    `;

    const restartBtn = container.querySelector('#go-restart');
    restartBtn.addEventListener('click', onRestart);
    container.querySelector('#go-levels').addEventListener('click', onLevelSelect);
    container.querySelector('#go-menu').addEventListener('click', onMainMenu);
    restartBtn.focus();
  }
}
