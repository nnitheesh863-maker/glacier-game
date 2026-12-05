import { PALETTE } from '../utils/Constants.js';

export class SnowCornice {
  /**
   * Shearing snow cornice hazard:
   * - mode: 'ledge' (crumbles shortly after player steps on it or periodically, then reforms)
   * - mode: 'avalanche' (oscillating/shearing snow shelf that drops damaging snow bursts)
   */
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.w = config.w ?? 110;
    this.h = config.h ?? 26;
    this.mode = config.mode ?? 'ledge';
    this.warningDuration = config.warningDuration ?? 1.05;
    this.collapseDuration = config.collapseDuration ?? 3.2;
    this.cyclePeriod = config.cyclePeriod ?? 5.5;
    this.phaseOffset = config.phaseOffset ?? 0;

    this.state = 'INTACT'; // INTACT | WARNING | COLLAPSED
    this.timer = this.phaseOffset;
    this.triggeredByStep = false;
  }

  reset() {
    this.state = 'INTACT';
    this.timer = this.phaseOffset;
    this.triggeredByStep = false;
  }

  triggerWarning() {
    if (this.state === 'INTACT') {
      this.state = 'WARNING';
      this.timer = this.warningDuration;
      this.triggeredByStep = true;
      return true;
    }
    return false;
  }

  update(dt, particles, audio) {
    if (this.mode === 'avalanche') {
      this.timer += dt;
      const cycle = this.timer % this.cyclePeriod;
      const warnStart = this.cyclePeriod - this.warningDuration - 0.9;
      const collapseStart = this.cyclePeriod - 0.9;

      if (cycle >= collapseStart) {
        if (this.state !== 'COLLAPSED') {
          this.state = 'COLLAPSED';
          audio?.playCorniceCollapse();
          particles?.emitBurst(this.x + this.w * 0.5, this.y + this.h, 14, PALETTE.snowWhite, 170);
        }
      } else if (cycle >= warnStart) {
        if (this.state !== 'WARNING') {
          this.state = 'WARNING';
          audio?.playIceCrack();
        }
        if (Math.random() < 0.45) {
          particles?.spawn({
            kind: 'ice',
            x: this.x + Math.random() * this.w,
            y: this.y + this.h,
            vx: (Math.random() - 0.5) * 35,
            vy: 40 + Math.random() * 60,
            size: 3,
            life: 0.7,
            color: PALETTE.snowWhite,
          });
        }
      } else {
        this.state = 'INTACT';
      }
      return;
    }

    // Step-triggered crumbling cornice ledge
    if (this.state === 'WARNING') {
      this.timer -= dt;
      if (Math.random() < 0.5) {
        particles?.spawn({
          kind: 'ice',
          x: this.x + Math.random() * this.w,
          y: this.y + this.h,
          vx: (Math.random() - 0.5) * 30,
          vy: 60,
          size: 3,
          life: 0.6,
          color: PALETTE.snowWhite,
        });
      }
      if (this.timer <= 0) {
        this.state = 'COLLAPSED';
        this.timer = this.collapseDuration;
        audio?.playCorniceCollapse();
        particles?.emitBurst(this.x + this.w * 0.5, this.y + 10, 16, PALETTE.snowWhite, 160);
      }
    } else if (this.state === 'COLLAPSED') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'INTACT';
        this.triggeredByStep = false;
      }
    }
  }

  getSolidRect() {
    if (this.mode !== 'ledge' || this.state === 'COLLAPSED') return null;
    return { x: this.x, y: this.y, w: this.w, h: this.h, oneWay: true };
  }

  getHazardRect() {
    if (this.mode !== 'avalanche' || this.state !== 'COLLAPSED') return null;
    return { x: this.x + 8, y: this.y + this.h, w: this.w - 16, h: 170 };
  }

  render(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;

    ctx.save();
    if (this.state === 'COLLAPSED') {
      if (this.mode === 'avalanche') {
        // Active snow shear cascade zone
        const grad = ctx.createLinearGradient(sx, sy + this.h, sx, sy + this.h + 170);
        grad.addColorStop(0, 'rgba(237, 248, 252, 0.85)');
        grad.addColorStop(0.6, 'rgba(104, 225, 242, 0.45)');
        grad.addColorStop(1, 'rgba(240, 93, 104, 0.12)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx + 8, sy + this.h, this.w - 16, 170);
      } else {
        // Dotted outline where snow ledge will reform
        ctx.strokeStyle = 'rgba(237, 248, 252, 0.25)';
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(sx, sy, this.w, this.h);
        ctx.setLineDash([]);
      }
      ctx.restore();
      return;
    }

    const shakeX = this.state === 'WARNING' ? (Math.random() - 0.5) * 4.5 : 0;
    const shakeY = this.state === 'WARNING' ? (Math.random() - 0.5) * 2.5 : 0;

    // Warning corridor indicator for avalanche mode
    if (this.mode === 'avalanche' && this.state === 'WARNING') {
      ctx.fillStyle = 'rgba(255, 180, 92, 0.16)';
      ctx.fillRect(sx + 8, sy + this.h, this.w - 16, 170);
      ctx.strokeStyle = PALETTE.hazardAmber;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(sx + 8, sy + this.h, this.w - 16, 170);
      ctx.setLineDash([]);
    }

    ctx.translate(sx + shakeX, sy + shakeY);

    // Snow overhang mass
    ctx.fillStyle = this.state === 'WARNING' ? '#FFE6C4' : PALETTE.snowWhite;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(this.w * 0.5, -5, this.w, 8);
    ctx.lineTo(this.w - 6, this.h);
    ctx.quadraticCurveTo(this.w * 0.65, this.h + 6, this.w * 0.35, this.h - 2);
    ctx.lineTo(6, this.h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = this.state === 'WARNING' ? PALETTE.hazardAmber : PALETTE.iceCyan;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fracture cracks when warning
    if (this.state === 'WARNING') {
      ctx.strokeStyle = PALETTE.dangerRed;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.w * 0.3, 2);
      ctx.lineTo(this.w * 0.38, 12);
      ctx.lineTo(this.w * 0.32, this.h - 2);
      ctx.moveTo(this.w * 0.68, 3);
      ctx.lineTo(this.w * 0.62, 14);
      ctx.stroke();

      // Amber warning diamond above cornice
      ctx.fillStyle = PALETTE.hazardAmber;
      ctx.beginPath();
      ctx.moveTo(this.w * 0.5, -22);
      ctx.lineTo(this.w * 0.5 + 8, -12);
      ctx.lineTo(this.w * 0.5, -2);
      ctx.lineTo(this.w * 0.5 - 8, -12);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}
