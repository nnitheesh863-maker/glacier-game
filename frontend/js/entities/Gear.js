import { PALETTE, TIMING_GRADES } from '../utils/Constants.js';
import { normalizeAngle, shortestAngleDiff, TAU } from '../utils/MathUtils.js';

export class Gear {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius ?? 48;
    this.teeth = config.teeth ?? 12;
    this.initialAngle = config.angle ?? 0;
    this.angle = this.initialAngle;
    this.angularVelocity = config.angularVelocity ?? 2.2;
    this.direction = config.direction ?? 1;
    this.safeGapAngle = normalizeAngle(config.safeGapAngle ?? -Math.PI / 2);
    this.goodTolerance = config.goodTolerance ?? 0.44;
    this.perfectTolerance = config.perfectTolerance ?? 0.18;
    this.baseFreezeDuration = config.freezeDuration ?? 5.5;

    this.frozen = false;
    this.freezeRemaining = 0;
    this.freezeTotal = this.baseFreezeDuration;
    this.lastGrade = null;
    this.requireSpotlight = Boolean(config.requireSpotlight);
    this.litBySpotlight = !this.requireSpotlight;
  }

  reset() {
    this.angle = this.initialAngle;
    this.frozen = false;
    this.freezeRemaining = 0;
    this.lastGrade = null;
  }

  /**
   * Evaluates alignment against the safe boarding gap.
   */
  evaluateAlignment() {
    const diff = Math.abs(shortestAngleDiff(this.angle, this.safeGapAngle));
    if (diff <= this.perfectTolerance) return TIMING_GRADES.PERFECT;
    if (diff <= this.goodTolerance) return TIMING_GRADES.GOOD;
    return TIMING_GRADES.MISS;
  }

  isNearSafeWindow() {
    const diff = Math.abs(shortestAngleDiff(this.angle, this.safeGapAngle));
    return diff <= this.goodTolerance * 1.15;
  }

  /**
   * Freeze the gear at its safe gap, extending duration by 25% on PERFECT timing.
   */
  freeze(grade) {
    this.frozen = true;
    this.lastGrade = grade;
    this.angle = this.safeGapAngle;
    const bonus = grade === TIMING_GRADES.PERFECT ? 1.25 : 1.0;
    this.freezeTotal = this.baseFreezeDuration * bonus;
    this.freezeRemaining = this.freezeTotal;
  }

  update(dt) {
    if (this.frozen) {
      this.freezeRemaining = Math.max(0, this.freezeRemaining - dt);
      if (this.freezeRemaining <= 0) {
        this.frozen = false;
        this.lastGrade = null;
      }
      return;
    }
    this.angle = normalizeAngle(this.angle + this.angularVelocity * this.direction * dt);
  }

  render(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;
    const r = this.radius;

    ctx.save();
    ctx.translate(sx, sy);

    // Outer target synchronization arc (static reference marker)
    const inWindow = this.isNearSafeWindow();
    ctx.save();
    ctx.strokeStyle = this.frozen
      ? PALETTE.auroraTeal
      : inWindow
        ? PALETTE.iceCyan
        : 'rgba(255, 180, 92, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, this.safeGapAngle - this.goodTolerance, this.safeGapAngle + this.goodTolerance);
    ctx.stroke();

    // Perfect zone inner tick
    ctx.strokeStyle = this.frozen ? PALETTE.snowWhite : PALETTE.auroraViolet;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, this.safeGapAngle - this.perfectTolerance, this.safeGapAngle + this.perfectTolerance);
    ctx.stroke();
    ctx.restore();

    // Rotating gear body
    ctx.save();
    ctx.rotate(this.angle);

    // Gear teeth
    const outerR = r + 7;
    const innerR = r - 4;
    ctx.fillStyle = this.frozen ? '#1F6A7B' : '#183C56';
    ctx.strokeStyle = this.frozen ? PALETTE.auroraTeal : PALETTE.iceCyan;
    ctx.lineWidth = 2;

    ctx.beginPath();
    for (let i = 0; i < this.teeth; i += 1) {
      const a0 = (i / this.teeth) * TAU;
      const a1 = a0 + (0.25 / this.teeth) * TAU;
      const a2 = a0 + (0.5 / this.teeth) * TAU;
      const a3 = a0 + (0.75 / this.teeth) * TAU;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = 'rgba(237, 248, 252, 0.25)';
    ctx.lineWidth = 4;
    for (let s = 0; s < 4; s += 1) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sa) * (r - 8), Math.sin(sa) * (r - 8));
      ctx.stroke();
    }

    // Safe boarding notch pointer (at local angle 0 so when gear.angle === safeGapAngle they align!)
    ctx.fillStyle = this.frozen ? PALETTE.auroraTeal : inWindow ? PALETTE.snowWhite : PALETTE.hazardAmber;
    ctx.beginPath();
    ctx.moveTo(r + 10, 0);
    ctx.lineTo(r - 12, -8);
    ctx.lineTo(r - 12, 8);
    ctx.closePath();
    ctx.fill();

    // Center hub
    ctx.fillStyle = PALETTE.midnightNavy;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.26, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = this.frozen ? PALETTE.auroraTeal : PALETTE.iceCyan;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();

    // Freeze countdown ring if frozen
    if (this.frozen && this.freezeTotal > 0) {
      const pct = this.freezeRemaining / this.freezeTotal;
      ctx.strokeStyle = pct < 0.28 ? PALETTE.hazardAmber : PALETTE.auroraTeal;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
      ctx.stroke();
    }

    ctx.restore();
  }
}
