import { GAME_STATES, LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE, PHYSICS } from '../utils/Constants.js';
import { rectsOverlap } from '../utils/MathUtils.js';
import { EventBus } from './EventBus.js';
import { GameState } from './GameState.js';
import { GameLoop } from './GameLoop.js';
import { Camera } from './Camera.js';
import { AudioManager } from './AudioManager.js';
import { AssetLoader } from './AssetLoader.js';
import { InputManager } from '../engine/InputManager.js';
import { Physics } from '../engine/Physics.js';
import { CollisionManager } from '../engine/CollisionManager.js';
import { ParticleSystem } from '../engine/ParticleSystem.js';
import { LightingSystem } from '../engine/LightingSystem.js';
import { Renderer } from '../engine/Renderer.js';
import { Renderer3D } from '../three/Renderer3D.js';
import { Player } from '../entities/Player.js';
import { LevelManager } from '../systems/LevelManager.js';
import { LEVELS_LIST } from '../levels/levelConfig.js';
import { PuzzleManager } from '../systems/PuzzleManager.js';
import { HazardManager } from '../systems/HazardManager.js';
import { ScoreManager } from '../systems/ScoreManager.js';
import { SaveManager } from '../systems/SaveManager.js';
import { HUD } from '../ui/HUD.js';
import { SceneManager } from './SceneManager.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.eventBus = new EventBus();
    this.gameState = new GameState(this.eventBus);
    this.camera = new Camera();
    this.audio = new AudioManager();
    this.assetLoader = new AssetLoader();
    this.input = new InputManager();
    this.particles = new ParticleSystem();
    this.lighting = new LightingSystem();
    this.renderer = null;
    this._lastWindForce = 0;

    this.saveManager = new SaveManager(this.eventBus);
    this.scoreManager = new ScoreManager(this.eventBus);
    this.levelManager = new LevelManager();
    this.puzzleManager = new PuzzleManager(this.eventBus, this.audio, this.particles, this.scoreManager);
    this.hazardManager = new HazardManager(this.audio, this.particles);

    this.hud = new HUD(this.eventBus, this.audio, () => this.togglePause());
    this.sceneManager = new SceneManager({
      gameState: this.gameState,
      saveManager: this.saveManager,
      audio: this.audio,
      hud: this.hud,
    });

    this.player = new Player(80, 450);
    this.scene = null;
    this._tutorialIndex = 0;
    this._tutorialTimer = 0;
    this._victoryDelay = 0;

    this._lowFpsStreak = 0;
    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: (alpha, rawDt) => this.render(alpha, rawDt),
      onFps: (fps) => {
        this.eventBus.emit('hud:fps', { fps });
        if (fps > 0 && fps < 35) {
          this._lowFpsStreak += 1;
          if (this._lowFpsStreak >= 3) {
            this.renderer?.stepDownQuality?.();
            this._lowFpsStreak = 0;
          }
        } else {
          this._lowFpsStreak = 0;
        }
      },
    });
  }

  async boot() {
    this.gameState.set(GAME_STATES.LOADING);
    const loaderEl = document.getElementById('boot-loader');
    const loaderText = document.getElementById('boot-status-text');
    const loaderBar = document.getElementById('boot-bar-fill');
    const setLoader = (pct, msg) => {
      if (loaderBar) loaderBar.style.width = `${pct}%`;
      if (loaderText && msg) loaderText.textContent = msg;
    };
    const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

    setLoader(18, 'Awakening Glacier Engine...');
    await nextFrame();
    await this.assetLoader.loadAll((p, msg) => setLoader(18 + p * 22, msg));

    setLoader(50, 'Forging 3D Alpine World & HDR Bloom...');
    await nextFrame();
    const renderer3d = new Renderer3D(this.canvas);
    this.renderer = renderer3d.webglReady
      ? renderer3d
      : new Renderer(this.canvas, this.assetLoader, this.lighting);

    setLoader(85, 'Calibrating Stroboscope Systems...');
    await nextFrame();

    // Apply persisted settings (keep mobile bloom off by default for smooth 60 FPS unless manually toggled)
    const settings = this.saveManager.getSettings();
    this.audio.setSettings(settings);
    this.camera.reducedMotion = Boolean(settings.reducedMotion);
    this.renderer.setBloomEnabled?.(settings.highGraphics !== false && !this.renderer.isMobile);
    this.hud.updateTouchVisibility(settings.showTouchControls);

    // Wire audio gesture unlock
    const unlock = () => {
      this.audio.initOnGesture();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    // Bind touch buttons
    document.querySelectorAll('.touch-btn').forEach((btn) => {
      const action = btn.dataset.action;
      if (action) this.input.bindTouchButton(btn, action);
    });

    // Bind status bar controls
    this._bindStatusBar();

    this.sceneManager.setCallbacks({
      startLevel: (levelId) => this.startLevel(levelId),
      restartLevel: () => this.restartLevel(),
      resumeGame: () => this.resumeGame(),
      getCurrentLevelTitle: () => this.scene ? `Level ${String(this.scene.id).padStart(2, '0')} — ${this.scene.title}` : '',
    });

    this.eventBus.on('ui:toggleMute', () => {
      const current = this.saveManager.getSettings().muted;
      this.saveManager.updateSettings({ muted: !current });
      this.audio.setSettings(this.saveManager.getSettings());
    });

    this.eventBus.on('ui:toggleTouch', () => {
      const cur = this.saveManager.getSettings().showTouchControls;
      const next = cur === 'on' ? 'off' : cur === 'off' ? 'auto' : 'on';
      this.saveManager.updateSettings({ showTouchControls: next });
      this.hud.updateTouchVisibility(next);
    });

    this.eventBus.on('ui:restartLevel', () => {
      this.restartLevel();
    });

    window.addEventListener('resize', () => {
      this.hud.updateTouchVisibility(this.saveManager.getSettings().showTouchControls);
    });

    this.eventBus.on('settings:updated', (s) => {
      this.camera.reducedMotion = Boolean(s.reducedMotion);
      this.renderer.setBloomEnabled?.(s.highGraphics !== false);
    });

    this.eventBus.on('puzzle:flash', (payload) => {
      this.saveManager.emitLiveEvent('game:flash', payload);
    });

    // Connect backend asynchronously (never blocks boot or offline play)
    this.saveManager.connectBackend();

    setLoader(100, 'Ready for Ascent');
    this.sceneManager.showMainMenu();
    this.loop.start();
    await nextFrame();
    if (loaderEl) loaderEl.classList.add('done');

    // Popup asks new players for their climber name on startup so their runs show on the Leaderboard
    if (this.saveManager.getProfile().displayName === 'Guest Climber') {
      this.sceneManager.showWelcomePopup();
    }
  }

  _bindStatusBar() {
    const connDot = document.getElementById('connection-dot');
    const connLabel = document.getElementById('connection-label');
    const nameDisplay = document.getElementById('climber-name-display');
    const profBtn = document.getElementById('btn-open-profile');
    const lbBtn = document.getElementById('btn-open-leaderboard');

    const refreshStatus = () => {
      const st = this.saveManager.connectionState;
      const prof = this.saveManager.getProfile();
      nameDisplay.textContent = prof.displayName;
      connDot.className = 'status-dot';

      if (st.online) {
        if (st.storageMode === 'mongodb') {
          connDot.classList.add('status-dot--online');
          connLabel.textContent = `Live Relay · MongoDB Atlas · ${st.activeClimbers} online`;
        } else {
          connDot.classList.add('status-dot--memory');
          connLabel.textContent = `Live Relay · Server Memory · ${st.activeClimbers} online`;
        }
      } else {
        connDot.classList.add('status-dot--offline');
        connLabel.textContent = 'Offline Mode · Local Storage Save';
      }
    };

    refreshStatus();
    this.eventBus.on('connection:updated', refreshStatus);
    this.eventBus.on('profile:updated', refreshStatus);

    profBtn.addEventListener('click', () => {
      this.audio.initOnGesture();
      this.sceneManager.showProfileModal();
    });

    lbBtn.addEventListener('click', () => {
      this.audio.initOnGesture();
      this.sceneManager.showLeaderboard(this.gameState.current);
    });
  }

  startLevel(levelId) {
    this.audio.initOnGesture();
    const cfg = LEVELS_LIST.find((l) => l.id === Number(levelId)) || LEVELS_LIST[0];
    this.sceneManager.fadeTransition(
      () => {
        this._initLevel(levelId);
        this.sceneManager.showGameplay();
      },
      {
        tag: `STAGE ${String(cfg.id).padStart(2, '0')} · ${cfg.difficulty.toUpperCase()}`,
        title: cfg.title,
        subtitle: cfg.subtitle,
      }
    );
  }

  restartLevel() {
    if (!this.scene) return;
    this.audio.initOnGesture();
    this.sceneManager.fadeTransition(
      () => {
        this._initLevel(this.scene.id);
        this.sceneManager.showGameplay();
      },
      {
        tag: `RESTART · STAGE ${String(this.scene.id).padStart(2, '0')}`,
        title: this.scene.title,
        subtitle: 'Resetting gears, cornices & stroboscopes...',
      }
    );
  }

  _initLevel(levelId) {
    const scene = this.levelManager.loadLevel(levelId);
    this.scene = scene;
    this.player.reset(scene.spawn.x, scene.spawn.y);
    this.player.enterDoorFacing = false;
    scene.enterHomeProgress = 0;
    scene.player = this.player;
    this.renderer.invalidateLevelCache?.();
    this.particles.clear();
    this.scoreManager.reset();
    this.puzzleManager.reset();
    this.hazardManager.reset();
    this._victoryDelay = 0;

    this.camera.configure(scene.worldWidth, scene.worldHeight, scene.spawn.x - 200, 0);
    this.audio.setStormIntensity(scene.stormIntensity);

    this.eventBus.emit('hud:level', {
      id: scene.id,
      title: scene.title,
      difficulty: scene.difficulty,
      objective: scene.tutorialSteps[0] || scene.objectiveText,
    });
    this.eventBus.emit('hud:health', { health: this.player.health, maxHealth: this.player.maxHealth });
    this.eventBus.emit('hud:checkpoint', { label: 'Base Camp' });
    this.eventBus.emit('hud:bridgeTimer', { active: false, remaining: 0, ratio: 0 });
    this.eventBus.emit('hud:prompt', { text: null });

    this._tutorialIndex = 0;
    this._tutorialTimer = scene.tutorialSteps.length > 0 ? 5.5 : 0;

    // Ensure anyone who starts playing is immediately registered on the Live Leaderboard
    this.saveManager.setDisplayName(this.saveManager.getProfile().displayName);
    this.saveManager.emitLiveEvent('game:levelStart', { levelId: scene.id });
  }

  togglePause() {
    if (this.gameState.is(GAME_STATES.PLAYING)) {
      this.sceneManager.showPauseMenu(
        `Level ${String(this.scene.id).padStart(2, '0')} — ${this.scene.title}`
      );
    } else if (this.gameState.is(GAME_STATES.PAUSED)) {
      this.resumeGame();
    }
  }

  resumeGame() {
    if (this.gameState.is(GAME_STATES.PAUSED)) {
      this.sceneManager.showGameplay();
    }
  }

  update(dt) {
    if (this.input.wasMutePressed()) {
      this.eventBus.emit('ui:toggleMute');
    }

    if (this.input.wasPausePressed() && (this.gameState.is(GAME_STATES.PLAYING) || this.gameState.is(GAME_STATES.PAUSED))) {
      this.togglePause();
      this.input.endFrame();
      return;
    }

    if (this.input.wasRestartPressed()) {
      if (this.gameState.is(GAME_STATES.PLAYING) || this.gameState.is(GAME_STATES.GAME_OVER)) {
        this.restartLevel();
        this.input.endFrame();
        return;
      }
    }

    if (!this.gameState.is(GAME_STATES.PLAYING) || !this.scene) {
      this.input.endFrame();
      return;
    }

    const scene = this.scene;

    // Walk onto the step, turn toward the glowing home doorway, and walk inside before Victory screen
    if (this._victoryDelay > 0) {
      this._victoryDelay -= dt;
      const totalDur = 1.65;
      const elapsed = Math.min(1, (totalDur - this._victoryDelay) / totalDur);
      const targetX = scene.exitGate.x + scene.exitGate.w * 0.5 - this.player.w * 0.5;
      this.player.x += (targetX - this.player.x) * Math.min(1, dt * 8);

      if (elapsed < 0.28) {
        // Phase 1: Walk horizontally to center of the home threshold
        this.player.enterDoorFacing = false;
        this.player.vx = 135;
        this.player.victoryPose = false;
        scene.enterHomeProgress = 0;
      } else if (elapsed < 0.82) {
        // Phase 2: Turn toward the door (-Z) and walk inside the warm glowing home
        this.player.enterDoorFacing = true;
        this.player.vx = 145;
        this.player.victoryPose = false;
        scene.enterHomeProgress = (elapsed - 0.28) / 0.54;
      } else {
        // Phase 3: Pause inside the warm sanctuary with celebratory pose
        this.player.enterDoorFacing = true;
        this.player.vx = 0;
        this.player.victoryPose = true;
        scene.enterHomeProgress = 1;
      }

      this.player.updateTimers(dt, this.audio, this.particles);
      this.camera.update(dt, this.player.x, this.player.y, 0);
      this.particles.update(dt, this.camera.x, LOGICAL_WIDTH, LOGICAL_HEIGHT, scene.stormIntensity, 0);
      if (this._victoryDelay <= 0) {
        const result = this.scoreManager.finalizeLevel(
          this.levelManager.currentLevelConfig,
          this.player.health
        );
        this.saveManager.recordLevelResult(scene.id, result);
        this.sceneManager.showVictory({
          levelConfig: this.levelManager.currentLevelConfig,
          result,
          isFinalVictory: scene.id === 5,
        });
      }
      this.input.endFrame();
      return;
    }

    this.scoreManager.elapsedTime += dt;

    // Tutorial step cycling on Level 1
    if (scene.tutorialSteps.length > 0 && this._tutorialTimer > 0) {
      this._tutorialTimer -= dt;
      if (this._tutorialTimer <= 0 && this._tutorialIndex < scene.tutorialSteps.length - 1) {
        this._tutorialIndex += 1;
        this._tutorialTimer = 6.5;
        this.eventBus.emit('hud:objective', { text: scene.tutorialSteps[this._tutorialIndex] });
      }
    }

    if (scene.flashPulse > 0) {
      scene.flashPulse = Math.max(0, scene.flashPulse - dt * 2.2);
    }

    // Player Controls & Movement
    const moveDir = (this.input.isRight() ? 1 : 0) - (this.input.isLeft() ? 1 : 0);
    if (moveDir !== 0) this.player.facing = moveDir;
    if (this.input.wasJumpPressed()) {
      this.player.jumpBufferTimer = PHYSICS.jumpBufferTime;
    }

    const windForce = this.hazardManager.getActiveWindForce(scene, dt);
    this._lastWindForce = windForce;
    Physics.applyHorizontal(this.player, moveDir, this.input.isSprint(), windForce, dt);
    Physics.applyGravity(this.player, dt);

    if (this.player.tryJump()) {
      this.audio.playJump();
      this.particles.emitSnowPuff(this.player.x + this.player.w * 0.5, this.player.y + this.player.h, 5);
    }

    // Build active solid geometry (glacier platforms + locked bridges + intact cornice ledges)
    const solids = [...scene.platforms];
    for (const b of scene.bridges) {
      const rect = b.getSolidRect();
      if (rect) solids.push(rect);
    }
    for (const c of scene.cornices) {
      const rect = c.getSolidRect();
      if (rect) solids.push(rect);
    }

    const { landedNow } = CollisionManager.moveAndCollide(this.player, solids, dt);
    if (this.player.x + this.player.w > scene.worldWidth - 12) {
      this.player.x = scene.worldWidth - 12 - this.player.w;
      this.player.vx = 0;
    }

    if (landedNow) {
      this.audio.playLand();
      this.player.anim.playOneShot('land', 0.14);
      this.particles.emitSnowPuff(this.player.x + this.player.w * 0.5, this.player.y + this.player.h, 6);
    }

    this.player.updateTimers(dt, this.audio, this.particles);

    // Update puzzles, stroboscope, gears, spotlights, bridges
    this.puzzleManager.update(dt, scene, this.player, this.input, this.camera);

    // Update hazards
    const hazardResult = this.hazardManager.update(dt, scene, this.player, solids);
    if (hazardResult.hit) {
      this._handlePlayerHurt(hazardResult.reason);
    }

    // Checkpoints
    for (const cp of scene.checkpoints) {
      if (!cp.activated && rectsOverlap(this.player.getBounds(), cp)) {
        cp.activated = true;
        scene.activeCheckpoint = { x: cp.x, y: cp.y + cp.h, label: cp.label };
        this.audio.playCheckpoint();
        this.particles.emitBurst(cp.x + 12, cp.y + 12, 12, PALETTE.auroraTeal, 140);
        this.eventBus.emit('hud:checkpoint', { label: cp.label });
      }
    }

    // Crevasse Fall Check
    if (this.player.y > scene.worldHeight + 48) {
      this._handlePlayerFall();
    }

    // Exit Gate Check
    scene.exitGate.update(dt);
    if (rectsOverlap(this.player.getBounds(), scene.exitGate)) {
      this._triggerLevelClear();
    }

    this.camera.update(dt, this.player.x + this.player.w * 0.5, this.player.y + this.player.h * 0.5, this.player.vx);
    this.particles.update(dt, this.camera.x, LOGICAL_WIDTH, LOGICAL_HEIGHT, scene.stormIntensity, windForce);

    this.input.endFrame();
  }

  _handlePlayerHurt(reason) {
    if (!this.player.takeDamage(1)) return;
    this.audio.playHurt();
    this.camera.addShake(0.45);
    this.particles.emitBurst(
      this.player.x + this.player.w * 0.5,
      this.player.y + this.player.h * 0.5,
      14,
      PALETTE.dangerRed,
      160
    );
    this.eventBus.emit('hud:health', { health: this.player.health, maxHealth: this.player.maxHealth });

    if (this.player.dead) {
      this.scoreManager.recordDeath();
      this.sceneManager.showGameOver({
        levelTitle: `Level ${String(this.scene.id).padStart(2, '0')} — ${this.scene.title}`,
        reason,
      });
    }
  }

  _handlePlayerFall() {
    this.scoreManager.recordDeath();
    const took = this.player.takeDamage(1);
    if (took) {
      this.audio.playHurt();
      this.camera.addShake(0.5);
      this.eventBus.emit('hud:health', { health: this.player.health, maxHealth: this.player.maxHealth });
    }

    if (this.player.dead) {
      this.sceneManager.showGameOver({
        levelTitle: `Level ${String(this.scene.id).padStart(2, '0')} — ${this.scene.title}`,
        reason: 'Fell into the glacial crevasse.',
      });
    } else {
      const cp = this.scene.activeCheckpoint;
      this.player.respawnAtCheckpoint(cp.x, cp.y);
      this.particles.emitBurst(cp.x + 12, cp.y - 24, 12, PALETTE.iceCyan, 120);
    }
  }

  _triggerLevelClear() {
    this.player.facing = 1;
    this.player.vx = 120;
    this.scene.enterHomeProgress = 0;
    this.camera.setVictoryZoom(true);
    this.audio.playVictory();
    this.particles.emitBurst(
      this.scene.exitGate.x + this.scene.exitGate.w * 0.5,
      this.scene.exitGate.y + 30,
      28,
      PALETTE.auroraTeal,
      210
    );
    this._victoryDelay = 1.65;
  }

  render(_alpha, rawDt) {
    if (!this.renderer) return;
    if (
      this.gameState.is(GAME_STATES.PLAYING) ||
      this.gameState.is(GAME_STATES.PAUSED) ||
      this.gameState.is(GAME_STATES.LEVEL_COMPLETE) ||
      this.gameState.is(GAME_STATES.GAME_OVER) ||
      this.gameState.is(GAME_STATES.FINAL_VICTORY)
    ) {
      if (this.scene) {
        this.renderer.renderLevel(this.scene, this.camera, this.particles, rawDt, this._lastWindForce);
        return;
      }
    }
    this.renderer.renderMenuBackdrop(rawDt);
  }
}
