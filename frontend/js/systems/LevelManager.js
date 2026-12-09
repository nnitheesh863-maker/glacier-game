import { Gear } from '../entities/Gear.js';
import { Stroboscope } from '../entities/Stroboscope.js';
import { Bridge } from '../entities/Bridge.js';
import { Spotlight } from '../entities/Spotlight.js';
import { SnowCornice } from '../entities/SnowCornice.js';
import { FallingIce } from '../entities/FallingIce.js';
import { Checkpoint } from '../entities/Checkpoint.js';
import { ExitGate } from '../entities/ExitGate.js';
import { LEVELS_LIST } from '../levels/levelConfig.js';

/**
 * Instantiates level entity graphs and checkpoint state from static level configs.
 */
export class LevelManager {
  constructor() {
    this.currentLevelConfig = null;
    this.scene = null;
  }

  loadLevel(levelId) {
    const config = LEVELS_LIST.find((l) => l.id === Number(levelId)) || LEVELS_LIST[0];
    this.currentLevelConfig = config;

    this.scene = {
      id: config.id,
      title: config.title,
      difficulty: config.difficulty,
      worldWidth: config.worldWidth,
      worldHeight: config.worldHeight ?? 720,
      spawn: { ...config.spawn },
      ambientDarkness: config.ambientDarkness ?? 0.35,
      auroraIntensity: config.auroraIntensity ?? 0.55,
      stormIntensity: config.stormIntensity ?? 0.25,
      wind: config.wind ? { ...config.wind } : { baseForce: 0, gustVariance: 0, frequency: 0.8 },
      platforms: config.platforms.map((p) => ({ ...p })),
      decorPillars: (config.decorPillars || []).map((d) => ({ ...d })),
      gears: (config.gears || []).map((g) => new Gear(g)),
      stroboscopes: (config.stroboscopes || []).map((s) => new Stroboscope(s)),
      bridges: (config.bridges || []).map((b) => new Bridge(b)),
      spotlights: (config.spotlights || []).map((sp) => new Spotlight(sp)),
      cornices: (config.cornices || []).map((c) => new SnowCornice(c)),
      fallingIce: (config.fallingIce || []).map((fi) => new FallingIce(fi)),
      checkpoints: (config.checkpoints || []).map((cp) => new Checkpoint(cp)),
      exitGate: new ExitGate(config.exitGate),
      tutorialSteps: config.tutorialSteps ? [...config.tutorialSteps] : [],
      objectiveText: config.objectiveText,
      flashPulse: 0,
      activeCheckpoint: { x: config.spawn.x, y: config.spawn.y + 54, label: 'Base Camp' },
    };

    return this.scene;
  }

  resetScene() {
    if (!this.currentLevelConfig) return null;
    return this.loadLevel(this.currentLevelConfig.id);
  }
}
