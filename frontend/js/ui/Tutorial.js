const STEPS = [
  {
    num: 1,
    tag: 'STEP 01 · MOVEMENT',
    title: 'Move & Leap Across Glacier Ledges',
    description:
      'Use A / D (or Left / Right arrows, or ◀ / ▶ on phone) to run along snow ledges. Hold Shift to sprint and press Space (or ▲ JUMP) to leap small crevasse gaps.',
    tip: 'Coyote-time and jump buffering let you jump cleanly right at cliff edges.',
    svg: `
      <svg viewBox="0 0 460 170" width="100%" height="170" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="170" rx="12" fill="#061728" />
        <rect x="20" y="122" width="155" height="48" rx="4" fill="#164A68" />
        <rect x="20" y="118" width="155" height="10" rx="3" fill="#9FCDE8" />
        <rect x="255" y="106" width="185" height="64" rx="4" fill="#164A68" />
        <rect x="255" y="102" width="185" height="10" rx="3" fill="#9FCDE8" />
        <!-- Character silhouette -->
        <circle cx="115" cy="78" r="10" fill="#E63956" />
        <rect x="107" y="88" width="16" height="28" rx="4" fill="#E63956" />
        <!-- Curved jump arrow -->
        <path d="M 135 92 Q 195 34 268 82" fill="none" stroke="#29FFCA" stroke-width="4" stroke-dasharray="7 5" />
        <polygon points="274,88 258,86 266,72" fill="#29FFCA" />
        <text x="200" y="42" text-anchor="middle" fill="#68E1F2" font-family="Segoe UI, sans-serif" font-size="12" font-weight="700">JUMP →</text>
      </svg>
    `,
  },
  {
    num: 2,
    tag: 'STEP 02 · CLOCKWORK TIMING',
    title: 'Follow the Needle into the Cyan Arc',
    description:
      'Stand beside a violet Stroboscope pedestal and look up at the spinning gear. Follow the glowing amber pointer as it sweeps around the ring toward the 12-o’clock cyan & violet target arc.',
    tip: 'Wait for the needle to enter the glowing arc — hitting the violet center awards a PERFECT (+350 pts) lock.',
    svg: `
      <svg viewBox="0 0 460 170" width="100%" height="170" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="170" rx="12" fill="#061728" />
        <circle cx="230" cy="88" r="52" fill="none" stroke="#1E4F6E" stroke-width="9" />
        <circle cx="230" cy="88" r="34" fill="none" stroke="#D99B4E" stroke-width="4" />
        <!-- Cyan & violet target arc -->
        <path d="M 192 52 A 52 52 0 0 1 268 52" fill="none" stroke="#4EF2FF" stroke-width="10" stroke-linecap="round" />
        <path d="M 216 38 A 52 52 0 0 1 244 38" fill="none" stroke="#C08CFF" stroke-width="12" stroke-linecap="round" />
        <!-- Sweeping amber needle -->
        <polygon points="230,39 222,58 238,58" fill="#FF9A2E" />
        <!-- Guide arrows -->
        <path d="M 130 92 Q 145 48 182 46" fill="none" stroke="#FFB45C" stroke-width="3.5" />
        <polygon points="188,46 175,39 175,53" fill="#FFB45C" />
        <text x="95" y="108" text-anchor="middle" fill="#FFB45C" font-family="Segoe UI, sans-serif" font-size="11" font-weight="700">WATCH NEEDLE</text>
        <path d="M 335 44 L 282 48" fill="none" stroke="#68E1F2" stroke-width="3.5" />
        <polygon points="275,48 289,41 289,55" fill="#68E1F2" />
        <text x="380" y="48" text-anchor="middle" fill="#68E1F2" font-family="Segoe UI, sans-serif" font-size="11" font-weight="700">TARGET ARC</text>
      </svg>
    `,
  },
  {
    num: 3,
    tag: 'STEP 03 · STROBOSCOPE FLASH',
    title: 'Press F to Freeze the Gear & Lock the Bridge',
    description:
      'The moment the prompt flashes "NOW! Press F" (or tap ⚡ FLASH), fire the stroboscope! A shockwave locks the gear and extends the suspension bridge planks across the crevasse.',
    tip: 'Watch the Bridge Lock bar at the top center — cross before the timer runs out!',
    svg: `
      <svg viewBox="0 0 460 170" width="100%" height="170" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="170" rx="12" fill="#061728" />
        <rect x="20" y="122" width="120" height="48" fill="#164A68" />
        <rect x="320" y="122" width="120" height="48" fill="#164A68" />
        <!-- Stroboscope pedestal -->
        <rect x="92" y="88" width="16" height="34" fill="#3B647E" />
        <circle cx="100" cy="76" r="14" fill="none" stroke="#927AFF" stroke-width="4" />
        <circle cx="100" cy="76" r="24" fill="none" stroke="#29FFCA" stroke-width="2" stroke-dasharray="4 4" />
        <!-- Bridge planks extending -->
        <rect x="144" y="118" width="32" height="10" rx="2" fill="#29C9B5" />
        <rect x="180" y="118" width="32" height="10" rx="2" fill="#29C9B5" />
        <rect x="216" y="118" width="32" height="10" rx="2" fill="#29C9B5" />
        <rect x="252" y="118" width="32" height="10" rx="2" fill="#29C9B5" />
        <rect x="288" y="118" width="28" height="10" rx="2" fill="#29C9B5" />
        <!-- Arrows -->
        <path d="M 100 32 L 100 54" stroke="#927AFF" stroke-width="3.5" />
        <polygon points="100,60 93,48 107,48" fill="#927AFF" />
        <text x="100" y="24" text-anchor="middle" fill="#C08CFF" font-family="Segoe UI, sans-serif" font-size="11" font-weight="700">PRESS F HERE</text>
        <path d="M 165 92 L 295 92" stroke="#29FFCA" stroke-width="4" />
        <polygon points="304,92 290,84 290,100" fill="#29FFCA" />
        <text x="230" y="82" text-anchor="middle" fill="#29FFCA" font-family="Segoe UI, sans-serif" font-size="11" font-weight="700">BRIDGE LOCKS →</text>
      </svg>
    `,
  },
  {
    num: 4,
    tag: 'STEP 04 · SPOTLIGHTS & CORNICES',
    title: 'Wait for Spotlights & Outrun Snow Cracks',
    description:
      'In later stages, dark gears only respond while lit by a sweeping cyan spotlight cone. Keep moving across snow cornices whenever they shake or flash amber warning diamonds.',
    tip: 'Use checkpoints (glowing cairn orbs) along the ridge so a single fall never restarts the whole stage.',
    svg: `
      <svg viewBox="0 0 460 170" width="100%" height="170" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="170" rx="12" fill="#061728" />
        <!-- Spotlight beam -->
        <polygon points="150,16 70,155 230,155" fill="#68E1F2" opacity="0.22" />
        <circle cx="150" cy="18" r="8" fill="#68E1F2" />
        <circle cx="150" cy="96" r="24" fill="none" stroke="#29C9B5" stroke-width="4" />
        <path d="M 86 58 L 118 82" stroke="#68E1F2" stroke-width="3" />
        <polygon points="124,86 110,84 118,73" fill="#68E1F2" />
        <text x="72" y="48" text-anchor="middle" fill="#68E1F2" font-family="Segoe UI, sans-serif" font-size="11" font-weight="700">LIT GEAR</text>
        <!-- Cornice warning -->
        <rect x="290" y="106" width="110" height="22" rx="4" fill="#FFE6C4" stroke="#FFB45C" stroke-width="2" />
        <polygon points="345,64 356,78 345,92 334,78" fill="#FFB45C" />
        <path d="M 345 38 L 345 56" stroke="#FFB45C" stroke-width="3" />
        <polygon points="345,62 338,51 352,51" fill="#FFB45C" />
        <text x="345" y="30" text-anchor="middle" fill="#FFB45C" font-family="Segoe UI, sans-serif" font-size="11" font-weight="700">DANGER CRACKS</text>
      </svg>
    `,
  },
  {
    num: 5,
    tag: 'STEP 05 · SANCTUARY HOME',
    title: 'Enter the Glowing Home Doorway to Clear',
    description:
      'Cross the final ridge and walk straight into the warm golden Alpine Sanctuary Home doorway. Your score, stars, and time sync automatically to the Live Leaderboard!',
    tip: 'Try replaying stages for 3★ ratings and zero-death Perfect Flash streaks.',
    svg: `
      <svg viewBox="0 0 460 170" width="100%" height="170" xmlns="http://www.w3.org/2000/svg">
        <rect width="460" height="170" rx="12" fill="#061728" />
        <rect x="20" y="130" width="420" height="40" fill="#164A68" />
        <rect x="20" y="126" width="420" height="8" fill="#9FCDE8" />
        <!-- Home doorway -->
        <rect x="305" y="54" width="84" height="72" fill="#2A4E6A" />
        <polygon points="295,54 347,22 399,54" fill="#9FCDE8" />
        <rect x="325" y="70" width="44" height="56" rx="4" fill="#FFBE6B" />
        <circle cx="347" cy="96" r="24" fill="none" stroke="#29C9B5" stroke-width="3" />
        <!-- Path arrow into home -->
        <path d="M 110 102 L 292 102" stroke="#FFCA63" stroke-width="4.5" />
        <polygon points="304,102 288,93 288,111" fill="#FFCA63" />
        <circle cx="96" cy="84" r="10" fill="#E63956" />
        <rect x="88" y="94" width="16" height="30" rx="4" fill="#E63956" />
        <text x="200" y="90" text-anchor="middle" fill="#FFCA63" font-family="Segoe UI, sans-serif" font-size="12" font-weight="700">ENTER HOME →</text>
      </svg>
    `,
  },
];

export class Tutorial {
  static render(container, { onBack, onStartFirst }) {
    let stepIndex = 0;

    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        if (stepIndex < STEPS.length - 1) {
          stepIndex += 1;
          draw();
        }
      } else if (e.key === 'ArrowLeft') {
        if (stepIndex > 0) {
          stepIndex -= 1;
          draw();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const cleanup = () => window.removeEventListener('keydown', onKeyDown);

    const draw = () => {
      const s = STEPS[stepIndex];
      const isLast = stepIndex === STEPS.length - 1;

      container.innerHTML = `
        <section class="panel-modal panel-enter" style="max-width:680px">
          <div class="panel-header">
            <div>
              <span class="hero-tech-pill" style="display:inline-block;margin-bottom:6px">${s.tag}</span>
              <h2 class="panel-title">How to Play — Step ${s.num} of ${STEPS.length}</h2>
              <p class="panel-subtitle">${s.title}</p>
            </div>
            <button id="tut-close" class="btn" type="button">Close</button>
          </div>

          <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(104,225,242,0.26)">
            ${s.svg}
          </div>

          <div class="guide-card" style="gap:8px">
            <p style="font-size:0.96rem;color:var(--snow-white)">${s.description}</p>
            <p style="font-size:0.84rem;color:var(--aurora-teal)">💡 Tip: ${s.tip}</p>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div style="display:flex;gap:6px" aria-label="Tutorial steps">
              ${STEPS.map((item, idx) => `
                <button
                  type="button"
                  data-step-idx="${idx}"
                  class="btn-chip ${idx === stepIndex ? 'btn-chip--accent' : ''}"
                  style="padding:5px 10px"
                >${idx + 1}</button>
              `).join('')}
            </div>

            <div class="panel-actions">
              <button id="tut-prev" class="btn" type="button" ${stepIndex === 0 ? 'disabled' : ''}>← Prev</button>
              ${isLast && onStartFirst
                ? '<button id="tut-play" class="btn btn--primary" type="button">Play Level 01 →</button>'
                : '<button id="tut-next" class="btn btn--primary" type="button">Next →</button>'}
            </div>
          </div>
        </section>
      `;

      container.querySelector('#tut-close').addEventListener('click', () => {
        cleanup();
        onBack();
      });

      container.querySelector('#tut-prev').addEventListener('click', () => {
        if (stepIndex > 0) {
          stepIndex -= 1;
          draw();
        }
      });

      const nextBtn = container.querySelector('#tut-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          stepIndex = Math.min(STEPS.length - 1, stepIndex + 1);
          draw();
        });
        nextBtn.focus();
      }

      const playBtn = container.querySelector('#tut-play');
      if (playBtn) {
        playBtn.addEventListener('click', () => {
          cleanup();
          onStartFirst();
        });
        playBtn.focus();
      }

      container.querySelectorAll('[data-step-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          stepIndex = Number(btn.dataset.stepIdx);
          draw();
        });
      });
    };

    draw();
  }
}
