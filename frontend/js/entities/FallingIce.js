import { PALETTE } from '../utils/Constants.js';

/**
 * Proximity-triggered hanging icicle hazard with shake telegraph and respawn timer.
 */
export class FallingIce {
  constructor(config) {
    this.id = config.id;
    this.originX = config.x;
    this.originY = config.y;
    this.x = config.x;
    this.y = config.y;
    this.w = config.w ?? 24;
    this.h = config.h ?? 42;
    this.vy = 0;
    this.triggerRangeX = config.triggerRangeX ?? 95;
    this.respawnDelay = config.respawnDelay ?? 3.8;
    this.state = 'HANGING'; // HANGING | SHAKING | FALLING | SHATTERED
    this.timer = 0;
  }

  reset() {
    this.x = this.originX;
    this.y = this.originY;
    this.vy = 0;
    this.state = 'HANGING';
    this.timer = 0;
  }

  update(dt, player, solids, particles, audio) {
    if (this.state === 'HANGING') {
      if (player && Math.abs(player.x + player.w * 0.5 - (this.x + this.w * 0.5)) < this.triggerRangeX && player.y > this.y) {
        this.state = 'SHAKING';
        this.timer = 0.72;
        audio?.playIceCrack();
      }
    } else if (this.state === 'SHAKING') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'FALLING';
        this.vy = 60;
      }
    } else if (this.state === 'FALLING') {
      this.vy = Math.min(760, this.vy + 1250 * dt);
      this.y += this.vy * dt;

      const hitGround = solids.some(
        (s) => this.x + this.w > s.x && this.x < s.x + s.w && this.y + this.h >= s.y && this.y < s.y + s.h
      );
      if (hitGround || this.y > 760) {
        this.state = 'SHATTERED';
        this.timer = this.respawnDelay;
        particles?.emitBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, 10, PALETTE.iceCyan, 150);
      }
    } else if (this.state === 'SHATTERED') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.reset();
      }
    }
  }

  getHazardRect() {
    if (this.state !== 'FALLING') return null;
    return { x: this.x + 3, y: this.y + 4, w: this.w - 6, h: this.h - 6 };
  }

  render(ctx, camX, camY) {
    if (this.state === 'SHATTERED') return;
    const shake = this.state === 'SHAKING' ? (Math.random() - 0.5) * 4 : 0;
    const sx = this.x - camX + shake;
    const sy = this.y - camY;

    ctx.save();
    ctx.fillStyle = this.state === 'SHAKING' ? PALETTE.hazardAmber : PALETTE.iceCyan;
    ctx.strokeStyle = PALETTE.snowWhite;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + this.w, sy);
    ctx.lineTo(sx + this.w * 0.65, sy + this.h * 0.62);
    ctx.lineTo(sx + this.w * 0.5, sy + this.h);
    ctx.lineTo(sx + this.w * 0.25, sy + this.h * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
