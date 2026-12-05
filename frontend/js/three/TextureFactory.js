import * as THREE from '../vendor/three.module.js';

function makeCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { canvas: c, ctx: c.getContext('2d') };
}

function deterministicNoise(x, y, seed = 13) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

export class TextureFactory {
  constructor() {
    this.textures = {};
  }

  getAll() {
    if (this.textures.rockColor) return this.textures;
    this.textures = {
      ...this._createRockTextures(),
      ...this._createIceTextures(),
      ...this._createSnowTextures(),
      ...this._createMetalTextures(),
      snowParticle: this._createParticleTexture(),
    };
    return this.textures;
  }

  _createRockTextures() {
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);

    col.fillStyle = '#1b2b3a';
    col.fillRect(0, 0, size, size);
    bump.fillStyle = '#808080';
    bump.fillRect(0, 0, size, size);

    // Craggy strata and frost veins
    for (let i = 0; i < 420; i += 1) {
      const x = deterministicNoise(i, 1, 7) * size;
      const y = deterministicNoise(i, 2, 11) * size;
      const w = 10 + deterministicNoise(i, 3, 19) * 38;
      const h = 4 + deterministicNoise(i, 4, 23) * 16;
      const shade = Math.floor(24 + deterministicNoise(i, 5, 29) * 42);
      col.fillStyle = `rgb(${shade}, ${shade + 14}, ${shade + 26})`;
      col.fillRect(x, y, w, h);

      const bVal = Math.floor(85 + deterministicNoise(i, 6, 31) * 140);
      bump.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bump.fillRect(x, y, w, h);
    }

    // Wind-blown snow streaks trapped in rock ledges
    col.fillStyle = 'rgba(218, 238, 248, 0.32)';
    for (let i = 0; i < 70; i += 1) {
      const x = deterministicNoise(i, 9, 41) * size;
      const y = deterministicNoise(i, 10, 43) * size;
      col.fillRect(x, y, 16 + (i % 24), 2.5);
    }

    const rockColor = new THREE.CanvasTexture(colC);
    const rockBump = new THREE.CanvasTexture(bumpC);
    [rockColor, rockBump].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
    });
    rockColor.colorSpace = THREE.SRGBColorSpace;
    return { rockColor, rockBump };
  }

  _createIceTextures() {
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);

    const grad = col.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#164A68');
    grad.addColorStop(0.5, '#1D5E82');
    grad.addColorStop(1, '#0F3650');
    col.fillStyle = grad;
    col.fillRect(0, 0, size, size);

    bump.fillStyle = '#7c7c7c';
    bump.fillRect(0, 0, size, size);

    // Internal crystalline fractures
    for (let i = 0; i < 45; i += 1) {
      const sx = deterministicNoise(i, 1, 51) * size;
      const sy = deterministicNoise(i, 2, 53) * size;
      const ex = sx + (deterministicNoise(i, 3, 59) - 0.5) * 90;
      const ey = sy + (deterministicNoise(i, 4, 61) - 0.5) * 90;

      col.strokeStyle = 'rgba(104, 225, 242, 0.34)';
      col.lineWidth = 1.6;
      col.beginPath();
      col.moveTo(sx, sy);
      col.lineTo(ex, ey);
      col.stroke();

      bump.strokeStyle = 'rgba(220, 220, 220, 0.45)';
      bump.lineWidth = 2;
      bump.beginPath();
      bump.moveTo(sx, sy);
      bump.lineTo(ex, ey);
      bump.stroke();
    }

    const iceColor = new THREE.CanvasTexture(colC);
    const iceBump = new THREE.CanvasTexture(bumpC);
    [iceColor, iceBump].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    });
    iceColor.colorSpace = THREE.SRGBColorSpace;
    return { iceColor, iceBump };
  }

  _createSnowTextures() {
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);

    col.fillStyle = '#e7f4fa';
    col.fillRect(0, 0, size, size);
    bump.fillStyle = '#888888';
    bump.fillRect(0, 0, size, size);

    for (let i = 0; i < 650; i += 1) {
      const x = deterministicNoise(i, 1, 71) * size;
      const y = deterministicNoise(i, 2, 73) * size;
      const r = 1 + deterministicNoise(i, 3, 79) * 3.5;
      col.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(182, 218, 238, 0.3)';
      col.beginPath();
      col.arc(x, y, r, 0, Math.PI * 2);
      col.fill();

      const b = Math.floor(110 + deterministicNoise(i, 4, 83) * 110);
      bump.fillStyle = `rgb(${b},${b},${b})`;
      bump.beginPath();
      bump.arc(x, y, r * 1.4, 0, Math.PI * 2);
      bump.fill();
    }

    const snowColor = new THREE.CanvasTexture(colC);
    const snowBump = new THREE.CanvasTexture(bumpC);
    [snowColor, snowBump].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
    });
    snowColor.colorSpace = THREE.SRGBColorSpace;
    return { snowColor, snowBump };
  }

  _createMetalTextures() {
    const size = 128;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    col.fillStyle = '#2b475c';
    col.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const v = 35 + Math.floor(deterministicNoise(y, 1, 97) * 26);
      col.fillStyle = `rgba(${v + 20}, ${v + 40}, ${v + 55}, 0.35)`;
      col.fillRect(0, y, size, 1);
    }
    const metalColor = new THREE.CanvasTexture(colC);
    metalColor.wrapS = THREE.RepeatWrapping;
    metalColor.wrapT = THREE.RepeatWrapping;
    metalColor.colorSpace = THREE.SRGBColorSpace;
    return { metalColor };
  }

  _createParticleTexture() {
    const { canvas, ctx } = makeCanvas(64);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(220,245,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }
}
