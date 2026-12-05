import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from '../utils/Constants.js';

export class Renderer {
  constructor(canvas, assetLoader, lightingSystem) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.assetLoader = assetLoader;
    this.lighting = lightingSystem;
    this.icePattern = null;
    this._bgTime = 0;
  }

  _ensurePattern() {
    if (!this.icePattern) {
      const patCanvas = this.assetLoader.get('icePatternCanvas');
      if (patCanvas) {
        this.icePattern = this.ctx.createPattern(patCanvas, 'repeat');
      }
    }
  }

  renderMenuBackdrop(dt) {
    this._bgTime += dt;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this._drawSkyAndAurora(ctx, 0, 0.35);
    this._drawParallaxMountains(ctx, this._bgTime * 12, 0);
  }

  renderLevel(scene, camera, particles, dt) {
    this._bgTime += dt;
    this._ensurePattern();
    const ctx = this.ctx;
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const camX = camera.x + camera.shakeOffsetX;
    const camY = camera.y + camera.shakeOffsetY;

    // Layer 1: Aurora sky & distant alpine peaks
    this._drawSkyAndAurora(ctx, camX, scene.auroraIntensity ?? 0.5);
    this._drawParallaxMountains(ctx, camX, scene.stormIntensity ?? 0.25);

    ctx.save();
    if (camera.zoom !== 1) {
      ctx.translate(LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-LOGICAL_WIDTH * 0.5, -LOGICAL_HEIGHT * 0.5);
    }

    // Layer 2: Midground glacier walls, frozen waterfalls & abyss crevasse haze
    this._drawCrevasseMist(ctx, camX, camY);
    this._drawGlacierDecor(ctx, scene, camX, camY);

    // Mechanical Gears & Stroboscope Assemblies
    for (const gear of scene.gears) {
      gear.render(ctx, camX, camY);
    }
    for (const strobe of scene.stroboscopes) {
      strobe.render(ctx, camX, camY, scene.gears);
    }

    // Bridges (with visibility & lock animation)
    for (const bridge of scene.bridges) {
      bridge.render(ctx, camX, camY);
    }

    // Platforms (layered translucent ice + snow cap + icicles)
    for (const plat of scene.platforms) {
      this._drawPlatform(ctx, plat, camX, camY);
    }

    // Checkpoints & Exit Gate
    for (const cp of scene.checkpoints) {
      cp.render(ctx, camX, camY);
    }
    if (scene.exitGate) {
      scene.exitGate.render(ctx, camX, camY);
    }

    // Snow Cornices & Falling Ice
    for (const cornice of scene.cornices) {
      cornice.render(ctx, camX, camY);
    }
    for (const ice of scene.fallingIce) {
      ice.render(ctx, camX, camY);
    }

    // Player Mountaineer
    if (scene.player) {
      scene.player.render(ctx, camX, camY);
    }

    // Spotlight emitters (physical tower/lamp heads)
    for (const sp of scene.spotlights) {
      sp.renderEmitter(ctx, camX, camY);
    }

    // Particles & Flash Shockwaves
    particles.render(ctx, camX, camY);

    ctx.restore();

    // Dynamic Darkness & Spotlight Cone Masking
    this.lighting.renderLighting(ctx, {
      cameraX: camX,
      cameraY: camY,
      ambientDarkness: scene.ambientDarkness ?? 0.35,
      spotlights: scene.spotlights,
      player: scene.player,
      stroboscopes: scene.stroboscopes,
      exitGate: scene.exitGate,
      flashPulse: scene.flashPulse ?? 0,
    });
  }

  _drawSkyAndAurora(ctx, camX, auroraStrength) {
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    sky.addColorStop(0, '#04101B');
    sky.addColorStop(0.55, PALETTE.midnightNavy);
    sky.addColorStop(1, '#0C2B42');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle distant stars
    ctx.fillStyle = 'rgba(237, 248, 252, 0.45)';
    for (let i = 0; i < 36; i += 1) {
      const sx = ((i * 197 - camX * 0.03) % LOGICAL_WIDTH + LOGICAL_WIDTH) % LOGICAL_WIDTH;
      const sy = 28 + ((i * 89) % 210);
      const r = (i % 3 === 0) ? 1.5 : 0.9;
      ctx.fillRect(sx, sy, r, r);
    }

    // Flowing Aurora Borealis ribbons
    ctx.save();
    for (let band = 0; band < 2; band += 1) {
      const grad = ctx.createLinearGradient(0, 50 + band * 50, 0, 260 + band * 40);
      if (band === 0) {
        grad.addColorStop(0, 'rgba(41, 201, 181, 0)');
        grad.addColorStop(0.45, `rgba(41, 201, 181, ${(0.22 * auroraStrength).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(41, 201, 181, 0)');
      } else {
        grad.addColorStop(0, 'rgba(146, 122, 255, 0)');
        grad.addColorStop(0.5, `rgba(146, 122, 255, ${(0.2 * auroraStrength).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(146, 122, 255, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 240);
      for (let x = 0; x <= LOGICAL_WIDTH; x += 64) {
        const wave =
          Math.sin(x * 0.0045 + this._bgTime * (0.4 + band * 0.15) - camX * 0.0004) * 32 +
          Math.cos(x * 0.009 - this._bgTime * 0.25) * 16;
        ctx.lineTo(x, 115 + band * 34 + wave);
      }
      ctx.lineTo(LOGICAL_WIDTH, 280);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParallaxMountains(ctx, camX, stormIntensity) {
    // Far mountain ridge
    ctx.fillStyle = '#092238';
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT);
    const farShift = camX * 0.12;
    const farPeaks = [0, 180, 340, 520, 700, 910, 1120, 1340, 1520];
    const farHeights = [430, 240, 330, 190, 310, 220, 350, 210, 410];
    for (let i = 0; i < farPeaks.length; i += 1) {
      const px = ((farPeaks[i] - farShift) % 1520 + 1520) % 1520 - 120;
      if (i === 0) ctx.lineTo(-120, 440);
      ctx.lineTo(px, farHeights[i]);
    }
    ctx.lineTo(LOGICAL_WIDTH + 120, 430);
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Mid mountain glacier silhouettes
    ctx.fillStyle = '#0E3148';
    const midShift = camX * 0.26;
    ctx.beginPath();
    ctx.moveTo(-80, LOGICAL_HEIGHT);
    for (let x = -80; x <= LOGICAL_WIDTH + 140; x += 140) {
      const worldSample = x + midShift;
      const h = 365 + Math.sin(worldSample * 0.0042) * 85 + Math.cos(worldSample * 0.011) * 34;
      ctx.lineTo(x, h);
    }
    ctx.lineTo(LOGICAL_WIDTH + 140, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Atmospheric storm haze
    if (stormIntensity > 0.1) {
      const haze = ctx.createLinearGradient(0, 360, 0, LOGICAL_HEIGHT);
      haze.addColorStop(0, 'rgba(104, 225, 242, 0)');
      haze.addColorStop(1, `rgba(22, 74, 104, ${(0.28 + stormIntensity * 0.22).toFixed(3)})`);
      ctx.fillStyle = haze;
      ctx.fillRect(0, 360, LOGICAL_WIDTH, LOGICAL_HEIGHT - 360);
    }
  }

  _drawCrevasseMist(ctx, camX, camY) {
    const mistGrad = ctx.createLinearGradient(0, LOGICAL_HEIGHT - 160, 0, LOGICAL_HEIGHT);
    mistGrad.addColorStop(0, 'rgba(7, 26, 43, 0)');
    mistGrad.addColorStop(0.65, 'rgba(7, 26, 43, 0.72)');
    mistGrad.addColorStop(1, 'rgba(4, 16, 27, 0.96)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, LOGICAL_HEIGHT - 160, LOGICAL_WIDTH, 160);
  }

  _drawGlacierDecor(ctx, scene, camX, camY) {
    for (const pillar of scene.decorPillars || []) {
      const sx = pillar.x - camX * 0.7;
      if (sx + pillar.w < -40 || sx > LOGICAL_WIDTH + 40) continue;
      const sy = pillar.y - camY * 0.7;
      const grad = ctx.createLinearGradient(sx, sy, sx + pillar.w, sy + pillar.h);
      grad.addColorStop(0, 'rgba(22, 74, 104, 0.55)');
      grad.addColorStop(1, 'rgba(7, 26, 43, 0.2)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sx, sy + pillar.h);
      ctx.lineTo(sx + pillar.w * 0.2, sy);
      ctx.lineTo(sx + pillar.w * 0.85, sy + 24);
      ctx.lineTo(sx + pillar.w, sy + pillar.h);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawPlatform(ctx, plat, camX, camY) {
    const sx = plat.x - camX;
    const sy = plat.y - camY;
    if (sx + plat.w < -60 || sx > LOGICAL_WIDTH + 60) return;

    ctx.save();
    // Main faceted glacier body
    ctx.beginPath();
    ctx.moveTo(sx, sy + 8);
    ctx.lineTo(sx + 8, sy);
    ctx.lineTo(sx + plat.w - 8, sy);
    ctx.lineTo(sx + plat.w, sy + 8);
    ctx.lineTo(sx + plat.w - 6, sy + plat.h);
    ctx.lineTo(sx + 6, sy + plat.h);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(sx, sy, sx, sy + plat.h);
    bodyGrad.addColorStop(0, '#1D5C7E');
    bodyGrad.addColorStop(0.35, PALETTE.glacierBlue);
    bodyGrad.addColorStop(1, '#082035');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Ice texture overlay
    if (this.icePattern) {
      ctx.save();
      ctx.clip();
      ctx.translate(-camX % 128, -camY % 128);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = this.icePattern;
      ctx.fillRect(sx + (camX % 128), sy + (camY % 128), plat.w, plat.h);
      ctx.restore();
    }

    // Translucent cyan edge rim
    ctx.strokeStyle = 'rgba(104, 225, 242, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Layered snow cap along top surface
    ctx.fillStyle = PALETTE.snowWhite;
    ctx.beginPath();
    ctx.moveTo(sx - 2, sy + 9);
    ctx.quadraticCurveTo(sx + 4, sy - 3, sx + 14, sy - 2);
    ctx.lineTo(sx + plat.w - 14, sy - 2);
    ctx.quadraticCurveTo(sx + plat.w - 4, sy - 3, sx + plat.w + 2, sy + 9);
    ctx.lineTo(sx + plat.w - 10, sy + 12);
    ctx.quadraticCurveTo(sx + plat.w * 0.5, sy + 7, sx + 10, sy + 12);
    ctx.closePath();
    ctx.fill();

    // Hanging icicles underneath ledges
    if (plat.icicles !== false && plat.h < 220) {
      ctx.fillStyle = 'rgba(104, 225, 242, 0.55)';
      const step = 36;
      for (let ix = sx + 18; ix < sx + plat.w - 16; ix += step) {
        const len = 10 + ((ix * 13) % 14);
        ctx.beginPath();
        ctx.moveTo(ix - 4, sy + plat.h - 2);
        ctx.lineTo(ix + 4, sy + plat.h - 2);
        ctx.lineTo(ix, sy + plat.h + len);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
