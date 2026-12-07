import { PALETTE } from '../utils/Constants.js';
import { isPointInCone, normalizeAngle } from '../utils/MathUtils.js';

/**
 * Sweeping mountain spotlight beam that unlocks shadow-gated stroboscopes and bridges.
 */
export class Spotlight {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.initialAngle = config.angle ?? Math.PI * 0.5;
    this.angle = this.initialAngle;
    this.sweepMode = config.sweepMode ?? 'oscillate'; // 'oscillate' | 'continuous'
    this.angularSpeed = config.angularSpeed ?? 0.75;
    this.minAngle = config.minAngle ?? Math.PI * 0.2;
    this.maxAngle = config.maxAngle ?? Math.PI * 0.8;
    this.halfSpread = config.halfSpread ?? 0.34;
    this.range = config.range ?? 540;
    this._dir = config.initialDir ?? 1;
  }

  reset() {
    this.angle = this.initialAngle;
    this._dir = 1;
  }

  update(dt) {
    if (this.sweepMode === 'continuous') {
      this.angle = normalizeAngle(this.angle + this.angularSpeed * dt);
    } else {
      this.angle += this.angularSpeed * this._dir * dt;
      if (this.angle >= this.maxAngle) {
        this.angle = this.maxAngle;
        this._dir = -1;
      } else if (this.angle <= this.minAngle) {
        this.angle = this.minAngle;
        this._dir = 1;
      }
    }
  }

  containsPoint(px, py) {
    return isPointInCone(px, py, this.x, this.y, this.angle, this.halfSpread, this.range);
  }

  renderEmitter(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;
    ctx.save();
    ctx.translate(sx, sy);

    // Mount bracket
    ctx.fillStyle = '#0D263A';
    ctx.strokeStyle = PALETTE.iceCyan;
    ctx.lineWidth = 1.5;
    ctx.fillRect(-10, -14, 20, 14);
    ctx.strokeRect(-10, -14, 20, 14);

    // Rotating lens housing
    ctx.rotate(this.angle);
    ctx.fillStyle = '#184966';
    ctx.beginPath();
    ctx.roundRect(-8, -10, 24, 20, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.iceCyan;
    ctx.beginPath();
    ctx.arc(14, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
