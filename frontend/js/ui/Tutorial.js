export class Tutorial {
  static render(container, { onBack }) {
    container.innerHTML = `
      <section class="panel-modal panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Field Manual — How to Play</h2>
            <p class="panel-subtitle">Master the stroboscope shutter, spotlight cones, and alpine hazards.</p>
          </div>
          <button id="tut-back" class="btn btn--primary" type="button">Got It</button>
        </div>

        <div class="guide-grid">
          <article class="guide-card">
            <h3>1. Stroboscope & Gears</h3>
            <p>
              Stand beside a pedestal and watch the spinning gear's amber pointer. Press <kbd class="hud-kbd">F</kbd>
              the instant it enters the glowing cyan arc. <strong>Perfect</strong> flashes grant longer bridge lock times and bonus score.
            </p>
          </article>
          <article class="guide-card">
            <h3>2. Rotating Spotlights</h3>
            <p>
              Darkened gears cannot be synchronized reliably. Wait until the sweeping cyan searchlight cone illuminates
              the mechanism before triggering your stroboscope flash.
            </p>
          </article>
          <article class="guide-card">
            <h3>3. Cornices & Hazards</h3>
            <p>
              Snow cornices crack and flash amber warnings before shearing off. Cross unstable ledges briskly, dodge
              falling icicles, and compensate for strong alpine wind gusts in higher stages.
            </p>
          </article>
          <article class="guide-card">
            <h3>4. Controls</h3>
            <p>
              Move with <kbd class="hud-kbd">A/D</kbd> or Arrows, hold <kbd class="hud-kbd">Shift</kbd> to sprint,
              <kbd class="hud-kbd">Space</kbd> to jump, <kbd class="hud-kbd">F</kbd> to flash, <kbd class="hud-kbd">R</kbd> to instant-restart,
              and <kbd class="hud-kbd">Esc</kbd> to pause.
            </p>
          </article>
        </div>
      </section>
    `;

    const back = container.querySelector('#tut-back');
    back.addEventListener('click', onBack);
    back.focus();
  }
}
