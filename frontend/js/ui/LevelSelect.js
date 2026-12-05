import { LEVELS_LIST } from '../levels/levelConfig.js';

function buildThumbnailSVG(level) {
  const accent = level.difficulty === 'Hard'
    ? '#F05D68'
    : level.difficulty === 'Medium'
      ? '#FFB45C'
      : '#29C9B5';

  return `
    <svg viewBox="0 0 260 92" width="100%" height="92" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="bg-${level.id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#04101B" />
          <stop offset="100%" stop-color="#0E3148" />
        </linearGradient>
      </defs>
      <rect width="260" height="92" fill="url(#bg-${level.id})" />
      <path d="M0 72 L45 36 L92 62 L145 24 L205 56 L260 30 L260 92 L0 92 Z" fill="#164A68" opacity="0.55" />
      ${level.spotlights.length > 0 ? `<polygon points="130,6 92,92 168,92" fill="#68E1F2" opacity="0.18" />` : ''}
      <rect x="0" y="68" width="78" height="24" fill="#164A68" />
      <rect x="182" y="64" width="78" height="28" fill="#164A68" />
      <line x1="78" y1="68" x2="182" y2="68" stroke="${accent}" stroke-width="3" stroke-dasharray="6 4" />
      <circle cx="130" cy="36" r="16" fill="none" stroke="#68E1F2" stroke-width="2.5" />
      <circle cx="130" cy="36" r="6" fill="${accent}" />
    </svg>
  `;
}

export class LevelSelect {
  static render(container, { progress, onSelectLevel, onBack }) {
    const unlocked = progress.unlockedLevel || 1;

    const cardsHtml = LEVELS_LIST.map((lvl) => {
      const saved = progress.levels?.[String(lvl.id)];
      const isLocked = lvl.id > unlocked;
      const diffClass = `diff-pill--${lvl.difficulty.toLowerCase()}`;
      const stars = saved?.stars || 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      return `
        <button
          class="level-card ${isLocked ? 'level-card--locked' : ''}"
          data-level-id="${lvl.id}"
          type="button"
          ${isLocked ? 'disabled aria-disabled="true"' : ''}
        >
          <div class="level-card-thumb">${buildThumbnailSVG(lvl)}</div>
          <div class="level-card-top">
            <span class="level-num">LEVEL ${String(lvl.id).padStart(2, '0')}</span>
            <span class="diff-pill ${diffClass}">${lvl.difficulty}</span>
          </div>
          <h3 class="level-card-title">${lvl.title}</h3>
          <p class="level-card-desc">${lvl.subtitle}</p>
          <div class="level-card-footer">
            <span>${isLocked ? 'Locked' : saved?.completed ? `Best: ${saved.bestScore.toLocaleString()}` : 'Ready'}</span>
            <span class="stars-row" aria-label="${stars} out of 3 stars">${starStr}</span>
          </div>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <section class="panel-modal panel-enter">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Select Expedition Stage</h2>
            <p class="panel-subtitle">Complete each stage to unlock the next glacial crossing.</p>
          </div>
          <button id="ls-back" class="btn" type="button">Back</button>
        </div>
        <div class="levels-grid">${cardsHtml}</div>
      </section>
    `;

    container.querySelector('#ls-back').addEventListener('click', onBack);
    const buttons = container.querySelectorAll('.level-card:not([disabled])');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelectLevel(Number(btn.dataset.levelId));
      });
    });
    (buttons[0] || container.querySelector('#ls-back')).focus();
  }
}
