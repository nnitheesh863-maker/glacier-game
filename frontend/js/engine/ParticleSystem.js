import { PALETTE } from '../utils/Constants.js';

const MAX_PARTICLES = 280;

/**
 * Fixed-size ring-buffer particle pool and expanding stroboscope shockwave manager.
 */
export class ParticleSystem {
  constructor() {
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      kind: 'snow',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2,
      life: 0,
      maxLife: 1,
      color: PALETTE.snowWhite,
      alpha: 1,
    }));
    this.cursor = 0;
    this.shockwaves = [];
  }

  clear() {
    for (const p of this.pool) p.active = false;
    this.shockwaves.length = 0;
  }

  spawn({ kind = 'spark', x, y, vx, vy, size = 3, life = 0.6, color = PALETTE.iceCyan }) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = life;
    p.maxLife = life;
    p.color = color;
    p.alpha = 1;
  }

  spawnShockwave({ x, y, maxRadius = 240, color = PALETTE.auroraViolet, duration = 0.55 }) {
    this.shockwaves.push({
      x,
      y,
      radius: 16,
      maxRadius,
      color,
      life: duration,
      maxLife: duration,
    });
  }

  emitBurst(x, y, count, color, speed = 150) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.spawn({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 2 + Math.random() * 3,
        life: 0.35 + Math.random() * 0.45,
        color,
      });
    }
  }

  emitSnowPuff(x, y, count = 7) {
    for (let i = 0; i < count; i += 1) {
      this.spawn({
        kind: 'snow',
        x: x + (Math.random() - 0.5) * 20,
        y,
        vx: (Math.random() - 0.5) * 90,
        vy: -25 - Math.random() * 55,
        size: 2 + Math.random() * 2.5,
        life: 0.35 + Math.random() * 0.25,
        color: PALETTE.snowWhite,
      });
    }
  }

  update(dt, cameraX, viewWidth, viewHeight, stormLevel = 0.25, windForce = 0) {
    // Ambient falling snow & wind streaks
    const snowRate = Math.floor(2 + stormLevel * 6);
    for (let i = 0; i < snowRate; i += 1) {
      if (Math.random() < 0.75) {
        this.spawn({
          kind: 'ambientSnow',
          x: cameraX + Math.random() * (viewWidth + 240) - 120,
          y: -12,
          vx: windForce * 0.65 + (Math.random() - 0.5) * 35,
          vy: 65 + Math.random() * (65 + stormLevel * 90),
          size: 1.5 + Math.random() * 2.3,
          life: 4.5,
          color: PALETTE.snowWhite,
        });
      }
    }

    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0 || p.y > viewHeight + 40) {
        p.active = false;
        continue;
      }
      if (p.kind === 'spark' || p.kind === 'ice') {
        p.vy += 420 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        sw.radius = 16 + (sw.maxRadius - 16) * (1 - Math.pow(1 - progress, 3));
      }
    }
  }

  render(ctx, cameraX, cameraY) {
    for (const p of this.pool) {
      if (!p.active) continue;
      const sx = p.x - cameraX;
      const sy = p.y - cameraY;
      ctx.globalAlpha = p.kind === 'ambientSnow' ? Math.min(0.68, p.alpha * 0.75) : p.alpha;
      ctx.fillStyle = p.color;

      if (p.kind === 'ice') {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p.life * 6);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 1.4);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x - cameraX, sw.y - cameraY, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalAlpha = 1;
  }
}
