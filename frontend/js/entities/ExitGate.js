import { PALETTE } from '../utils/Constants.js';

/**
 * Illuminated sanctuary extraction arch marking the end of each alpine crossing.
 */
export class ExitGate {
  constructor(config) {
    this.x = config.x;
    this.y = config.y;
    this.w = config.w ?? 64;
    this.h = config.h ?? 88;
    this.pulse = 0;
  }

  update(dt) {
    this.pulse += dt * 3;
  }

  render(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;

    ctx.save();
    // Alpine extraction arch
    ctx.fillStyle = '#0B2438';
    ctx.strokeStyle = PALETTE.auroraTeal;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(sx, sy, this.w, this.h, [28, 28, 4, 4]);
    ctx.fill();
    ctx.stroke();

    // Inner portal glow
    const glowAlpha = 0.45 + Math.sin(this.pulse) * 0.18;
    const grad = ctx.createRadialGradient(
      sx + this.w * 0.5,
      sy + this.h * 0.55,
      6,
      sx + this.w * 0.5,
      sy + this.h * 0.55,
      this.w * 0.6
    );
    grad.addColorStop(0, `rgba(104, 225, 242, ${(glowAlpha + 0.25).toFixed(2)})`);
    grad.addColorStop(0.6, `rgba(41, 201, 181, ${glowAlpha.toFixed(2)})`);
    grad.addColorStop(1, 'rgba(7, 26, 43, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx + 6, sy + 10, this.w - 12, this.h - 12);

    // Summit beacon spire
    ctx.fillStyle = PALETTE.snowWhite;
    ctx.beginPath();
    ctx.arc(sx + this.w * 0.5, sy - 6, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
