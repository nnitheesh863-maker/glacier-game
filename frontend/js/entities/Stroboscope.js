import { PALETTE, TIMING_GRADES } from '../utils/Constants.js';
import { TAU } from '../utils/MathUtils.js';

export class Stroboscope {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.gearIds = config.gearIds ?? [];
    this.cooldown = config.cooldown ?? 1.1;
    this.cooldownRemaining = 0;
    this.shutterAngle = 0;
    this.shutterSpeed = config.shutterSpeed ?? 4.2;
    this.interactRadius = config.interactRadius ?? 86;
    this.activeGlow = false;
    this.flashTimer = 0;
    this.lastGrade = null;
    this.requireSpotlight = Boolean(config.requireSpotlight);
    this.litBySpotlight = !this.requireSpotlight;
  }

  reset() {
    this.cooldownRemaining = 0;
    this.shutterAngle = 0;
    this.activeGlow = false;
    this.flashTimer = 0;
    this.lastGrade = null;
  }

  isReady() {
    return this.cooldownRemaining <= 0;
  }

  isPlayerInRange(player) {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy <= this.interactRadius * this.interactRadius;
  }

  /**
   * Trigger a stroboscope flash pulse against linked gears, validating darkness gates.
   */
  trigger(gears) {
    if (!this.isReady()) return { triggered: false, reason: 'COOLDOWN' };

    const linkedGears = gears.filter((g) => this.gearIds.includes(g.id));
    if (linkedGears.length === 0) return { triggered: false, reason: 'NO_GEARS' };

    // Spotlight visibility requirement (Level 2+)
    const darkGear = linkedGears.find((g) => g.requireSpotlight && !g.litBySpotlight);
    if (this.requireSpotlight && !this.litBySpotlight) {
      this.cooldownRemaining = 0.5;
      return { triggered: true, grade: TIMING_GRADES.MISS, reason: 'DARKNESS' };
    }
    if (darkGear) {
      this.cooldownRemaining = 0.5;
      return { triggered: true, grade: TIMING_GRADES.MISS, reason: 'GEAR_UNLIT' };
    }

    // Evaluate all linked gears; overall grade is the worst across linked gears
    const grades = linkedGears.map((g) => g.evaluateAlignment());
    let overall = TIMING_GRADES.PERFECT;
    if (grades.includes(TIMING_GRADES.MISS)) {
      overall = TIMING_GRADES.MISS;
    } else if (grades.includes(TIMING_GRADES.GOOD)) {
      overall = TIMING_GRADES.GOOD;
    }

    this.lastGrade = overall;
    this.flashTimer = 0.45;

    if (overall === TIMING_GRADES.MISS) {
      this.cooldownRemaining = this.cooldown * 0.75;
      this.activeGlow = false;
      return { triggered: true, grade: TIMING_GRADES.MISS, gears: linkedGears };
    }

    linkedGears.forEach((g) => g.freeze(overall));
    this.cooldownRemaining = this.cooldown;
    this.activeGlow = true;
    return { triggered: true, grade: overall, gears: linkedGears };
  }

  update(dt, gears) {
    if (this.cooldownRemaining > 0) {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - dt);
    }
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }

    const linkedGears = gears.filter((g) => this.gearIds.includes(g.id));
    this.activeGlow = linkedGears.some((g) => g.frozen);

    const spinRate = this.activeGlow ? this.shutterSpeed * 0.25 : this.shutterSpeed;
    this.shutterAngle = (this.shutterAngle + spinRate * dt) % TAU;
  }

  render(ctx, camX, camY, gears = []) {
    const sx = this.x - camX;
    const sy = this.y - camY;

    ctx.save();

    // Mechanical linkage arms connecting stroboscope to its gears
    for (const g of gears) {
      if (!this.gearIds.includes(g.id)) continue;
      const gx = g.x - camX;
      const gy = g.y - camY;
      ctx.strokeStyle = g.frozen ? 'rgba(41, 201, 181, 0.5)' : 'rgba(104, 225, 242, 0.24)';
      ctx.lineWidth = 3;
      ctx.setLineDash(g.frozen ? [] : [6, 6]);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 26);
      ctx.lineTo(gx, gy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Pedestal base
    ctx.fillStyle = '#0D273C';
    ctx.strokeStyle = PALETTE.iceCyan;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy + 24);
    ctx.lineTo(sx - 10, sy - 22);
    ctx.lineTo(sx + 10, sy - 22);
    ctx.lineTo(sx + 18, sy + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rotating Shutter Disc Head
    ctx.translate(sx, sy - 30);

    // Outer synchronization aura
    ctx.strokeStyle = this.activeGlow
      ? PALETTE.auroraTeal
      : this.isReady()
        ? PALETTE.auroraViolet
        : 'rgba(255, 180, 92, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.stroke();

    // Shutter blades
    ctx.save();
    ctx.rotate(this.shutterAngle);
    ctx.fillStyle = '#143952';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TAU);
    ctx.fill();

    // 4 Aperture slots
    ctx.fillStyle = this.flashTimer > 0
      ? PALETTE.snowWhite
      : this.activeGlow
        ? PALETTE.auroraTeal
        : PALETTE.auroraViolet;
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 16, a, a + 0.36);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Cooldown ring
    if (!this.isReady()) {
      const pct = 1 - this.cooldownRemaining / this.cooldown;
      ctx.strokeStyle = PALETTE.hazardAmber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + TAU * pct);
      ctx.stroke();
    }

    ctx.restore();
  }
}
