export class HUD {
  constructor(eventBus, audio, onPauseClick) {
    this.eventBus = eventBus;
    this.audio = audio;
    this.onPauseClick = onPauseClick;

    this.root = document.getElementById('hud-layer');
    this.levelNum = document.getElementById('hud-level-num');
    this.levelName = document.getElementById('hud-level-name');
    this.levelDiff = document.getElementById('hud-level-diff');
    this.heartsWrap = document.getElementById('hud-hearts');
    this.checkpointPill = document.getElementById('hud-checkpoint-pill');
    this.objectiveText = document.getElementById('hud-objective-text');
    this.bridgeTimerWrap = document.getElementById('hud-bridge-timer-wrap');
    this.bridgeTimerFill = document.getElementById('hud-bridge-timer-fill');
    this.bridgeTimerText = document.getElementById('hud-bridge-timer-text');
    this.strobeArc = document.getElementById('hud-strobe-arc');
    this.strobeStatus = document.getElementById('hud-strobe-status');
    this.scoreVal = document.getElementById('hud-score-val');
    this.fpsVal = document.getElementById('hud-fps-val');
    this.menuFpsVal = document.getElementById('menu-fps-val');
    this.feedbackBanner = document.getElementById('hud-feedback-banner');
    this.feedbackGrade = document.getElementById('hud-feedback-grade');
    this.feedbackDetail = document.getElementById('hud-feedback-detail');
    this.promptPill = document.getElementById('hud-prompt-pill');
    this.promptKey = document.getElementById('hud-prompt-key');
    this.promptText = document.getElementById('hud-prompt-text');
    this.muteBtn = document.getElementById('hud-mute-btn');
    this.pauseBtn = document.getElementById('hud-pause-btn');
    this.touchToggleBtn = document.getElementById('hud-touch-btn');
    this.touchControls = document.getElementById('touch-controls');
    this.touchRestartBtn = document.getElementById('touch-restart-btn');

    this._feedbackTimer = null;
    this._bind();
  }

  _bind() {
    this.pauseBtn.addEventListener('click', () => this.onPauseClick());
    this.muteBtn.addEventListener('click', () => {
      this.eventBus.emit('ui:toggleMute');
    });
    this.touchToggleBtn?.addEventListener('click', () => {
      this.eventBus.emit('ui:toggleTouch');
    });
    this.touchRestartBtn?.addEventListener('click', () => {
      this.eventBus.emit('ui:restartLevel');
    });

    this.eventBus.on('hud:level', ({ id, title, difficulty, objective }) => {
      this.levelNum.textContent = String(id).padStart(2, '0');
      this.levelName.textContent = title;
      this.levelDiff.textContent = difficulty;
      this.objectiveText.textContent = objective;
    });

    this.eventBus.on('hud:objective', ({ text }) => {
      this.objectiveText.textContent = text;
    });

    this.eventBus.on('hud:health', ({ health, maxHealth }) => {
      this.heartsWrap.innerHTML = '';
      for (let i = 0; i < maxHealth; i += 1) {
        const div = document.createElement('div');
        div.className = i < health ? 'hud-heart' : 'hud-heart hud-heart--empty';
        this.heartsWrap.appendChild(div);
      }
    });

    this.eventBus.on('hud:checkpoint', ({ label }) => {
      this.checkpointPill.textContent = label;
      this.checkpointPill.classList.remove('hud-chip--muted');
    });

    this.eventBus.on('hud:bridgeTimer', ({ active, remaining, ratio }) => {
      if (!active) {
        this.bridgeTimerWrap.classList.add('hidden');
        return;
      }
      this.bridgeTimerWrap.classList.remove('hidden');
      this.bridgeTimerFill.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
      this.bridgeTimerText.textContent = `${remaining.toFixed(1)}s`;
    });

    this.eventBus.on('hud:strobe', ({ ready, charge }) => {
      const circumference = 94.25;
      this.strobeArc.style.strokeDashoffset = String(circumference * (1 - charge));
      this.strobeStatus.textContent = ready ? 'Ready' : 'Charging';
    });

    this.eventBus.on('hud:score', ({ score }) => {
      this.scoreVal.textContent = score.toLocaleString();
    });

    this.eventBus.on('hud:fps', ({ fps }) => {
      const label = `${fps} FPS`;
      if (this.fpsVal) this.fpsVal.textContent = label;
      if (this.menuFpsVal) this.menuFpsVal.textContent = label;
    });

    this.eventBus.on('hud:prompt', ({ text, key }) => {
      if (!text) {
        this.promptPill.classList.add('hidden');
        return;
      }
      this.promptKey.textContent = key || 'F';
      this.promptText.textContent = text;
      this.promptPill.classList.remove('hidden');
    });

    this.eventBus.on('hud:feedback', ({ grade, detail }) => {
      clearTimeout(this._feedbackTimer);
      this.feedbackBanner.className = 'hud-feedback feedback-pop';
      if (grade === 'PERFECT') this.feedbackBanner.classList.add('hud-feedback--perfect');
      else if (grade === 'GOOD') this.feedbackBanner.classList.add('hud-feedback--good');
      else this.feedbackBanner.classList.add('hud-feedback--miss');

      this.feedbackGrade.textContent = grade;
      this.feedbackDetail.textContent = detail;
      this._feedbackTimer = setTimeout(() => {
        this.feedbackBanner.classList.add('hidden');
      }, 2200);
    });

    this.eventBus.on('settings:updated', (settings) => {
      this.muteBtn.textContent = settings.muted ? '🔇' : '🔊';
      this.updateTouchVisibility(settings.showTouchControls);
    });
  }

  updateTouchVisibility(mode) {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
    const isPhoneScreen = window.innerWidth <= 960;
    const show = mode === 'on' || (mode === 'auto' && (isTouch || isPhoneScreen));
    this.touchControls.classList.toggle('hidden', !show);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
    this.feedbackBanner.classList.add('hidden');
  }
}
