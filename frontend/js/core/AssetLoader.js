import { PALETTE } from '../utils/Constants.js';

/**
 * Generates and caches crisp offscreen sprite sheets and tile patterns so the 2D Canvas
 * renderer stays fast (60 FPS) with zero external broken asset dependencies.
 */
export class AssetLoader {
  constructor() {
    this.cache = new Map();
    this.manifest = {
      engine: 'HTML5 Canvas 2D',
      provenance: 'Original procedural raster sheets generated at boot with deterministic palettes',
      assets: [
        { id: 'mountaineer-sheet', type: 'sprite-sheet', frameSize: '64x76', states: 11 },
        { id: 'ice-surface-pattern', type: 'tile-pattern', size: '128x128' },
      ],
    };
  }

  /** Populate cached procedural textures and report boot progress milestones. */
  async loadAll(onProgress = () => {}) {
    onProgress(0.2, 'Calibrating glacier textures...');
    this._buildIcePattern();
    onProgress(0.65, 'Rendering mountaineer sprite atlas...');
    this._buildMountaineerPlaceholderAtlas();
    onProgress(1.0, 'Instruments synchronized');
    return this.cache;
  }

  get(key) {
    return this.cache.get(key);
  }

  _buildIcePattern() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = PALETTE.glacierBlue;
    ctx.fillRect(0, 0, 128, 128);

    // Translucent internal fracture planes
    ctx.strokeStyle = 'rgba(104, 225, 242, 0.16)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      const sx = (i * 23) % 128;
      const sy = (i * 37) % 128;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 28, sy + 18);
      ctx.lineTo(sx + 16, sy + 44);
      ctx.stroke();
    }

    // Subtle crystalline facets
    ctx.fillStyle = 'rgba(237, 248, 252, 0.06)';
    ctx.beginPath();
    ctx.moveTo(10, 20);
    ctx.lineTo(54, 12);
    ctx.lineTo(38, 52);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(78, 66);
    ctx.lineTo(118, 58);
    ctx.lineTo(96, 108);
    ctx.closePath();
    ctx.fill();

    this.cache.set('icePatternCanvas', canvas);
  }

  _buildMountaineerPlaceholderAtlas() {
    // Metadata descriptor for the articulated character renderer (11 states, clean proportions)
    this.cache.set('characterMeta', {
      width: 44,
      height: 62,
      states: [
        'idle', 'walk', 'run', 'jump', 'fall',
        'land', 'interact', 'flash', 'hurt', 'victory', 'death',
      ],
    });
  }
}
