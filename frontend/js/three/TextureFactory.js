import * as THREE from '../vendor/three.module.js';

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { canvas: c, ctx: c.getContext('2d') };
}

function hash2(x, y, seed = 13) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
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
      ...this._createTimberTextures(),
      snowParticle: this._createParticleTexture(),
      glowSprite: this._createGlowTexture(),
      skyGradient: this._createSkyGradientTexture(),
    };
    return this.textures;
  }

  _createRockTextures() {
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);
    const { canvas: roughC, ctx: rough } = makeCanvas(size);

    col.fillStyle = '#254a68';
    col.fillRect(0, 0, size, size);
    bump.fillStyle = '#707070';
    bump.fillRect(0, 0, size, size);
    rough.fillStyle = '#dcdcdc';
    rough.fillRect(0, 0, size, size);

    // Chiseled sunlit alpine masonry / stratified granite blocks
    const rows = 8;
    const rowH = size / rows;
    for (let r = 0; r < rows; r += 1) {
      const cols = 4 + (r % 2);
      const colW = size / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c += 1) {
        const x = c * colW + offset;
        const y = r * rowH;
        const v = hash2(c, r, 7);
        const shade = Math.floor(46 + v * 46);
        col.fillStyle = `rgb(${shade}, ${shade + 28}, ${shade + 54})`;
        col.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        const b = Math.floor(115 + v * 105);
        bump.fillStyle = `rgb(${b},${b},${b})`;
        bump.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

        col.strokeStyle = 'rgba(4, 12, 20, 0.72)';
        col.lineWidth = 3;
        col.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
      }
    }

    // Craggy rock facets & frost dusting
    for (let i = 0; i < 280; i += 1) {
      const x = hash2(i, 1, 19) * size;
      const y = hash2(i, 2, 23) * size;
      const w = 6 + hash2(i, 3, 29) * 28;
      const h = 3 + hash2(i, 4, 31) * 14;
      const bright = hash2(i, 5, 37);
      col.fillStyle = bright > 0.75
        ? 'rgba(186, 224, 245, 0.22)'
        : `rgba(${18 + Math.floor(bright * 40)}, ${32 + Math.floor(bright * 45)}, ${48 + Math.floor(bright * 55)}, 0.42)`;
      col.fillRect(x, y, w, h);

      const bv = Math.floor(70 + bright * 165);
      bump.fillStyle = `rgba(${bv},${bv},${bv},0.65)`;
      bump.fillRect(x, y, w, h);
    }

    // Glossy ice glaze patches in crevices
    for (let i = 0; i < 80; i += 1) {
      const x = hash2(i, 7, 41) * size;
      const y = hash2(i, 8, 43) * size;
      const rad = 12 + hash2(i, 9, 47) * 28;
      rough.fillStyle = 'rgba(55, 55, 55, 0.65)';
      rough.beginPath();
      rough.arc(x, y, rad, 0, Math.PI * 2);
      rough.fill();
    }

    const rockColor = new THREE.CanvasTexture(colC);
    const rockBump = new THREE.CanvasTexture(bumpC);
    const rockRough = new THREE.CanvasTexture(roughC);
    [rockColor, rockBump, rockRough].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
    });
    rockColor.colorSpace = THREE.SRGBColorSpace;
    return { rockColor, rockBump, rockRough };
  }

  _createIceTextures() {
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);

    const grad = col.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#0f3954');
    grad.addColorStop(0.45, '#1d658c');
    grad.addColorStop(0.8, '#2889aa');
    grad.addColorStop(1, '#114260');
    col.fillStyle = grad;
    col.fillRect(0, 0, size, size);

    bump.fillStyle = '#808080';
    bump.fillRect(0, 0, size, size);

    for (let i = 0; i < 42; i += 1) {
      const x = hash2(i, 1, 51) * size;
      const y = hash2(i, 2, 53) * size;
      const x2 = x + (hash2(i, 3, 59) - 0.5) * 140;
      const y2 = y + (hash2(i, 4, 61) - 0.5) * 140;
      const x3 = x + (hash2(i, 5, 67) - 0.5) * 120;
      const y3 = y + (hash2(i, 6, 71) - 0.5) * 120;

      col.fillStyle = `rgba(104, 225, 242, ${(0.06 + hash2(i, 7, 73) * 0.14).toFixed(2)})`;
      col.beginPath();
      col.moveTo(x, y);
      col.lineTo(x2, y2);
      col.lineTo(x3, y3);
      col.closePath();
      col.fill();

      col.strokeStyle = 'rgba(210, 248, 255, 0.42)';
      col.lineWidth = 1.4;
      col.stroke();

      bump.strokeStyle = 'rgba(235, 235, 235, 0.55)';
      bump.lineWidth = 2.2;
      bump.beginPath();
      bump.moveTo(x, y);
      bump.lineTo(x2, y2);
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

    const grad = col.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#9fcde8');
    grad.addColorStop(0.5, '#82b8d8');
    grad.addColorStop(1, '#94c5e2');
    col.fillStyle = grad;
    col.fillRect(0, 0, size, size);

    bump.fillStyle = '#828282';
    bump.fillRect(0, 0, size, size);

    for (let i = 0; i < 42; i += 1) {
      const y = (i / 42) * size;
      col.strokeStyle = i % 2 === 0 ? 'rgba(54, 114, 163, 0.38)' : 'rgba(202, 236, 255, 0.42)';
      col.lineWidth = 6 + (i % 5) * 2;
      col.beginPath();
      col.moveTo(0, y);
      col.bezierCurveTo(size * 0.33, y + 14, size * 0.66, y - 14, size, y);
      col.stroke();

      bump.strokeStyle = i % 2 === 0 ? 'rgba(105, 105, 105, 0.45)' : 'rgba(185, 185, 185, 0.45)';
      bump.lineWidth = 8;
      bump.beginPath();
      bump.moveTo(0, y);
      bump.bezierCurveTo(size * 0.33, y + 14, size * 0.66, y - 14, size, y);
      bump.stroke();
    }

    for (let i = 0; i < 320; i += 1) {
      const x = hash2(i, 1, 83) * size;
      const y = hash2(i, 2, 89) * size;
      col.fillStyle = 'rgba(220, 245, 255, 0.55)';
      col.fillRect(x, y, 2, 2);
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
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);

    col.fillStyle = '#244156';
    col.fillRect(0, 0, size, size);
    bump.fillStyle = '#808080';
    bump.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 2) {
      const v = 30 + Math.floor(hash2(y, 1, 97) * 32);
      col.fillStyle = `rgba(${v + 25}, ${v + 48}, ${v + 68}, 0.4)`;
      col.fillRect(0, y, size, 1);
    }

    for (let i = 16; i < size; i += 32) {
      for (const ry of [14, size - 14]) {
        col.fillStyle = '#5c829b';
        col.beginPath();
        col.arc(i, ry, 4, 0, Math.PI * 2);
        col.fill();
        bump.fillStyle = '#ececec';
        bump.beginPath();
        bump.arc(i, ry, 4, 0, Math.PI * 2);
        bump.fill();
      }
    }

    const metalColor = new THREE.CanvasTexture(colC);
    const metalBump = new THREE.CanvasTexture(bumpC);
    [metalColor, metalBump].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
    });
    metalColor.colorSpace = THREE.SRGBColorSpace;
    return { metalColor, metalBump };
  }

  _createTimberTextures() {
    const size = 256;
    const { canvas: colC, ctx: col } = makeCanvas(size);
    const { canvas: bumpC, ctx: bump } = makeCanvas(size);

    col.fillStyle = '#3c312c';
    col.fillRect(0, 0, size, size);
    bump.fillStyle = '#808080';
    bump.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 3) {
      const v = hash2(y, 3, 103);
      col.fillStyle = `rgba(${48 + Math.floor(v * 35)}, ${38 + Math.floor(v * 28)}, ${34 + Math.floor(v * 24)}, 0.55)`;
      col.fillRect(0, y, size, 2);
      const b = 95 + Math.floor(v * 80);
      bump.fillStyle = `rgb(${b},${b},${b})`;
      bump.fillRect(0, y, size, 2);
    }
    col.fillStyle = 'rgba(220, 242, 252, 0.36)';
    col.fillRect(0, 0, size, 12);
    col.fillRect(0, size - 12, size, 12);

    const timberColor = new THREE.CanvasTexture(colC);
    const timberBump = new THREE.CanvasTexture(bumpC);
    timberColor.colorSpace = THREE.SRGBColorSpace;
    return { timberColor, timberBump };
  }

  _createParticleTexture() {
    const { canvas, ctx } = makeCanvas(64);
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(210,245,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }

  _createGlowTexture() {
    const { canvas, ctx } = makeCanvas(128);
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(146,235,255,0.75)');
    g.addColorStop(0.65, 'rgba(104,225,242,0.18)');
    g.addColorStop(1, 'rgba(104,225,242,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }

  _createSkyGradientTexture() {
    const { canvas, ctx } = makeCanvas(512);
    // Rich sapphire -> electric teal -> aurora violet -> warm coral-rose horizon (zero whiteout!)
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#123266');
    g.addColorStop(0.28, '#1a68ab');
    g.addColorStop(0.54, '#24a4c9');
    g.addColorStop(0.74, '#7d6ee8');
    g.addColorStop(0.88, '#f09c8d');
    g.addColorStop(1.0, '#2772a3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}
