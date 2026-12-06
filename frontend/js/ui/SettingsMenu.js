export class SettingsMenu {
  static render(container, { settings, onChange, onBack }) {
    container.innerHTML = `
      <section class="panel-modal panel-modal--compact panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Audio & Accessibility</h2>
            <p class="panel-subtitle">Tune alpine ambience, sound effects, and motion comfort.</p>
          </div>
          <button id="set-back" class="btn btn--primary" type="button">Done</button>
        </div>

        <div class="settings-list">
          <label class="setting-row">
            <div class="setting-info">
              <span class="setting-name">Alpine Wind & Ambience</span>
              <span class="setting-hint">Atmospheric background audio</span>
            </div>
            <input id="set-music" class="range-input" type="range" min="0" max="1" step="0.05" value="${settings.musicVolume}" />
          </label>

          <label class="setting-row">
            <div class="setting-info">
              <span class="setting-name">Mechanical & Flash SFX</span>
              <span class="setting-hint">Gears, shutter flash, bridges, and hazards</span>
            </div>
            <input id="set-sfx" class="range-input" type="range" min="0" max="1" step="0.05" value="${settings.sfxVolume}" />
          </label>

          <label class="setting-row">
            <div class="setting-info">
              <span class="setting-name">Mute All Audio</span>
              <span class="setting-hint">Shortcut: M</span>
            </div>
            <input id="set-muted" type="checkbox" ${settings.muted ? 'checked' : ''} />
          </label>

          <label class="setting-row">
            <div class="setting-info">
              <span class="setting-name">HDR Unreal Bloom (3D Glow)</span>
              <span class="setting-hint">Cinema-grade glow on crystals, aurora, and portals</span>
            </div>
            <input id="set-bloom" type="checkbox" ${settings.highGraphics !== false ? 'checked' : ''} />
          </label>

          <label class="setting-row">
            <div class="setting-info">
              <span class="setting-name">Reduced Motion</span>
              <span class="setting-hint">Disables camera shake and intro camera pan</span>
            </div>
            <input id="set-motion" type="checkbox" ${settings.reducedMotion ? 'checked' : ''} />
          </label>
        </div>
      </section>
    `;

    container.querySelector('#set-music').addEventListener('input', (e) => {
      onChange({ musicVolume: Number(e.target.value) });
    });
    container.querySelector('#set-sfx').addEventListener('input', (e) => {
      onChange({ sfxVolume: Number(e.target.value) });
    });
    container.querySelector('#set-muted').addEventListener('change', (e) => {
      onChange({ muted: e.target.checked });
    });
    container.querySelector('#set-bloom').addEventListener('change', (e) => {
      onChange({ highGraphics: e.target.checked });
    });
    container.querySelector('#set-motion').addEventListener('change', (e) => {
      onChange({ reducedMotion: e.target.checked });
    });

    const back = container.querySelector('#set-back');
    back.addEventListener('click', onBack);
    back.focus();
  }
}
