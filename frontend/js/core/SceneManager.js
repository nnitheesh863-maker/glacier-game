import { GAME_STATES } from '../utils/Constants.js';
import { MainMenu } from '../ui/MainMenu.js';
import { LevelSelect } from '../ui/LevelSelect.js';
import { Tutorial } from '../ui/Tutorial.js';
import { SettingsMenu } from '../ui/SettingsMenu.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { VictoryScreen } from '../ui/VictoryScreen.js';
import { GameOverScreen } from '../ui/GameOverScreen.js';
import { LeaderboardModal } from '../ui/LeaderboardModal.js';

/**
 * Coordinates HTML overlay screens and transition veils across game states.
 */
export class SceneManager {
  constructor({ gameState, saveManager, audio, hud }) {
    this.gameState = gameState;
    this.saveManager = saveManager;
    this.audio = audio;
    this.hud = hud;

    this.overlayRoot = document.getElementById('ui-overlay-root');
    this.statusBar = document.getElementById('menu-status-bar');
    this.mount = document.getElementById('screen-mount');
    this.veil = document.getElementById('transition-veil');
    this.veilTag = document.getElementById('veil-stage-tag');
    this.veilTitle = document.getElementById('veil-stage-title');
    this.veilSub = document.getElementById('veil-stage-sub');
    this.veilBar = document.getElementById('veil-bar-fill');

    this.callbacks = {};
    this._returnToState = GAME_STATES.MAIN_MENU;
  }

  setCallbacks(callbacks) {
    this.callbacks = callbacks;
  }

  async fadeTransition(fn, meta = null) {
    if (this.veilTag) this.veilTag.textContent = meta?.tag || 'EXPEDITION';
    if (this.veilTitle) this.veilTitle.textContent = meta?.title || 'Crevasse Bridge';
    if (this.veilSub) this.veilSub.textContent = meta?.subtitle || 'Synchronizing instruments...';
    if (this.veilBar) this.veilBar.style.width = '18%';

    this.veil.classList.add('active');
    await new Promise((r) => setTimeout(r, 180));
    if (this.veilBar) this.veilBar.style.width = '68%';
    fn();
    await new Promise((r) => setTimeout(r, meta ? 260 : 80));
    if (this.veilBar) this.veilBar.style.width = '100%';
    await new Promise((r) => setTimeout(r, 110));
    this.veil.classList.remove('active');
  }

  showMainMenu() {
    this.gameState.set(GAME_STATES.MAIN_MENU);
    this.hud.hide();
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    MainMenu.render(this.mount, {
      profile: this.saveManager.getProfile(),
      progress: this.saveManager.getProgress(),
      connectionState: this.saveManager.connectionState,
      onStart: async (levelId, enteredName, asNewClimber) => {
        if (enteredName) {
          await this.saveManager.selectOrCreateClimber(enteredName, Boolean(asNewClimber));
        }
        if (levelId !== null) {
          const unlocked = this.saveManager.getProgress().unlockedLevel || 1;
          this.callbacks.startLevel(Math.min(levelId, unlocked));
        }
      },
      onLevelSelect: () => this.showLevelSelect(),
      onHowToPlay: () => this.showTutorial(),
      onSettings: () => this.showSettings(GAME_STATES.MAIN_MENU),
    });
  }

  showLevelSelect() {
    this.gameState.set(GAME_STATES.LEVEL_SELECT);
    this.hud.hide();
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    LevelSelect.render(this.mount, {
      progress: this.saveManager.getProgress(),
      onSelectLevel: (levelId) => this.callbacks.startLevel(levelId),
      onBack: () => this.showMainMenu(),
    });
  }

  showTutorial() {
    this.gameState.set(GAME_STATES.TUTORIAL);
    this.hud.hide();
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    Tutorial.render(this.mount, {
      onBack: () => this.showMainMenu(),
      onStartFirst: () => this.callbacks.startLevel(1),
    });
  }

  showSettings(returnState = GAME_STATES.MAIN_MENU) {
    this._returnToState = returnState;
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.toggle('hidden', returnState === GAME_STATES.PAUSED);

    SettingsMenu.render(this.mount, {
      settings: this.saveManager.getSettings(),
      onChange: (partial) => {
        this.saveManager.updateSettings(partial);
        this.audio.setSettings(this.saveManager.getSettings());
      },
      onBack: () => {
        if (this._returnToState === GAME_STATES.PAUSED) {
          this.showPauseMenu(this.callbacks.getCurrentLevelTitle());
        } else {
          this.showMainMenu();
        }
      },
    });
  }

  showGameplay() {
    this.gameState.set(GAME_STATES.PLAYING);
    this.mount.innerHTML = '';
    this.overlayRoot.classList.remove('interactive');
    this.statusBar.classList.add('hidden');
    this.hud.show();
  }

  showPauseMenu(levelTitle) {
    this.gameState.set(GAME_STATES.PAUSED);
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.add('hidden');

    PauseMenu.render(this.mount, {
      levelTitle,
      onResume: () => this.callbacks.resumeGame(),
      onRestart: () => this.callbacks.restartLevel(),
      onSettings: () => this.showSettings(GAME_STATES.PAUSED),
      onMainMenu: () => this.fadeTransition(() => this.showMainMenu()),
    });
  }

  showVictory({ levelConfig, result, isFinalVictory }) {
    this.gameState.set(isFinalVictory ? GAME_STATES.FINAL_VICTORY : GAME_STATES.LEVEL_COMPLETE);
    this.hud.hide();
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    VictoryScreen.render(this.mount, {
      levelConfig,
      result,
      isFinalVictory,
      connectionOnline: this.saveManager.connectionState.online,
      onNextLevel: () => this.callbacks.startLevel(levelConfig.id + 1),
      onReplay: () => this.callbacks.restartLevel(),
      onLeaderboard: () => this.showLeaderboard(GAME_STATES.LEVEL_COMPLETE),
      onMainMenu: () => this.fadeTransition(() => this.showMainMenu()),
    });
  }

  showGameOver({ levelTitle, reason }) {
    this.gameState.set(GAME_STATES.GAME_OVER);
    this.hud.hide();
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    GameOverScreen.render(this.mount, {
      levelTitle,
      reason,
      onRestart: () => this.callbacks.restartLevel(),
      onLevelSelect: () => this.showLevelSelect(),
      onMainMenu: () => this.fadeTransition(() => this.showMainMenu()),
    });
  }

  async showLeaderboard(fromState = GAME_STATES.MAIN_MENU) {
    this._returnToState = fromState;
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    await LeaderboardModal.renderLeaderboard(this.mount, {
      saveManager: this.saveManager,
      onBack: () => {
        if (this.gameState.is(GAME_STATES.MAIN_MENU)) this.showMainMenu();
        else if (this.gameState.is(GAME_STATES.LEVEL_SELECT)) this.showLevelSelect();
        else this.showMainMenu();
      },
    });
  }

  showProfileModal() {
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    LeaderboardModal.renderProfileModal(this.mount, {
      saveManager: this.saveManager,
      onBack: () => this.showMainMenu(),
    });
  }

  showWelcomePopup() {
    this.overlayRoot.classList.add('interactive');
    this.statusBar.classList.remove('hidden');

    LeaderboardModal.renderWelcomePopup(this.mount, {
      saveManager: this.saveManager,
      onDone: () => this.showMainMenu(),
    });
  }
}
