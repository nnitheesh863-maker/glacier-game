import { PALETTE } from '../utils/Constants.js';

/**
 * Mid-stage relay cairn storing respawn coordinates upon climber activation.
 */
export class Checkpoint {
  constructor(config) {
    this.id = config.id;
    this.label = config.label ?? 'Relay Cairn';
    this.x = config.x;
    this.y = config.y;
    this.w = 34;
    this.h = 54;
    this.activated = false;
  }

  reset() {
    this.activated = false;
  }

  render(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;

    ctx.save();
    // Pole
    ctx.strokeStyle = PALETTE.snowWhite;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + 8, sy + this.h);
    ctx.lineTo(sx + 8, sy + 6);
    ctx.stroke();

    // Pennant flag
    ctx.fillStyle = this.activated ? PALETTE.auroraTeal : PALETTE.hazardAmber;
    ctx.beginPath();
    ctx.moveTo(sx + 9, sy + 8);
    ctx.lineTo(sx + 34, sy + 16);
    ctx.lineTo(sx + 9, sy + 26);
    ctx.closePath();
    ctx.fill();

    // Lantern orb
    ctx.fillStyle = this.activated ? PALETTE.iceCyan : 'rgba(255, 180, 92, 0.5)';
    ctx.beginPath();
    ctx.arc(sx + 8, sy + 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
