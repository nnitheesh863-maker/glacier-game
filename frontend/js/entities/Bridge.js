import { PALETTE } from '../utils/Constants.js';

export class Bridge {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.w = config.w;
    this.h = config.h ?? 22;
    this.segments = config.segments ?? Math.max(4, Math.round(this.w / 44));
    this.requiredGearIds = config.requiredGearIds ?? [];
    this.dependsOnBridgeId = config.dependsOnBridgeId ?? null;
    this.requireSpotlight = Boolean(config.requireSpotlight);
    this.litBySpotlight = !this.requireSpotlight;

    this.state = 'COLLAPSED'; // COLLAPSED | EXTENDING | LOCKED | WARNING
    this.extension = 0;
    this.remainingTime = 0;
    this.maxDuration = 0;
    this.wasEverLocked = false;
  }

  reset() {
    this.state = 'COLLAPSED';
    this.extension = 0;
    this.remainingTime = 0;
    this.maxDuration = 0;
    this.wasEverLocked = false;
  }

  /**
   * Advance bridge extension state based on linked gear freezes and upstream bridges.
   */
  update(dt, gears, allBridges) {
    const reqGears = gears.filter((g) => this.requiredGearIds.includes(g.id));
    const allFrozen = reqGears.length > 0 && reqGears.every((g) => g.frozen);

    let dependencyMet = true;
    if (this.dependsOnBridgeId) {
      const dep = allBridges.find((b) => b.id === this.dependsOnBridgeId);
      dependencyMet = Boolean(dep && (dep.wasEverLocked || dep.extension > 0.8));
    }

    if (allFrozen && dependencyMet) {
      this.remainingTime = Math.min(...reqGears.map((g) => g.freezeRemaining));
      this.maxDuration = Math.max(...reqGears.map((g) => g.freezeTotal));
      this.extension = Math.min(1, this.extension + dt * 4.5);
      if (this.extension >= 0.98) {
        this.wasEverLocked = true;
        this.state = this.remainingTime <= 1.8 ? 'WARNING' : 'LOCKED';
      } else {
        this.state = 'EXTENDING';
      }
    } else {
      this.remainingTime = 0;
      this.extension = Math.max(0, this.extension - dt * 3.8);
      this.state = 'COLLAPSED';
    }
  }

  isSolid() {
    return this.extension >= 0.72;
  }

  getSolidRect() {
    if (!this.isSolid()) return null;
    return {
      x: this.x,
      y: this.y,
      w: this.w * this.extension,
      h: this.h,
      oneWay: false,
    };
  }

  render(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;
    const segW = this.w / this.segments;

    ctx.save();

    // Anchor pylons on both sides of the crevasse
    ctx.fillStyle = '#0F334D';
    ctx.strokeStyle = PALETTE.iceCyan;
    ctx.lineWidth = 1.5;
    ctx.fillRect(sx - 10, sy - 10, 12, this.h + 14);
    ctx.strokeRect(sx - 10, sy - 10, 12, this.h + 14);
    ctx.fillRect(sx + this.w - 2, sy - 10, 12, this.h + 14);
    ctx.strokeRect(sx + this.w - 2, sy - 10, 12, this.h + 14);

    // Ghost blueprint guide line across the crevasse
    ctx.strokeStyle = this.litBySpotlight
      ? 'rgba(104, 225, 242, 0.25)'
      : 'rgba(104, 225, 242, 0.08)';
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(sx, sy + this.h * 0.5);
    ctx.lineTo(sx + this.w, sy + this.h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    if (this.extension <= 0.02) {
      ctx.restore();
      return;
    }

    const jitterY = this.state === 'WARNING' ? Math.sin(performance.now() * 0.045) * 2.2 : 0;

    for (let i = 0; i < this.segments; i += 1) {
      const segProgress = Math.max(0, Math.min(1, this.extension * this.segments - i));
      if (segProgress <= 0) continue;

      const px = sx + i * segW + 2;
      const py = sy + jitterY + (1 - segProgress) * 14;
      const pw = (segW - 4) * segProgress;

      ctx.fillStyle = this.state === 'WARNING'
        ? 'rgba(255, 180, 92, 0.85)'
        : 'rgba(41, 201, 181, 0.82)';
      ctx.strokeStyle = this.state === 'WARNING' ? PALETTE.hazardAmber : PALETTE.snowWhite;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.roundRect(px, py, Math.max(4, pw), this.h - 4, 4);
      ctx.fill();
      ctx.stroke();

      // Mechanical locking rivet
      if (segProgress > 0.7) {
        ctx.fillStyle = PALETTE.midnightNavy;
        ctx.beginPath();
        ctx.arc(px + pw * 0.5, py + (this.h - 4) * 0.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
