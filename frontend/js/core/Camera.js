import { clamp, lerp } from '../utils/MathUtils.js';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/Constants.js';

/**
 * Smooth-follow 2D viewport camera with trauma shake, intro panning, and victory zoom.
 */
export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.zoom = 1;
    this.targetZoom = 1;
    this.worldWidth = 2400;
    this.worldHeight = 720;
    this.shakeTrauma = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
    this.reducedMotion = false;
    this.introPanTimer = 0;
    this.introPanDuration = 0;
    this.introStartX = 0;
    this.introStartY = 0;
  }

  configure(worldWidth, worldHeight, startX = 0, startY = 0) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.x = clamp(startX, 0, Math.max(0, worldWidth - LOGICAL_WIDTH));
    this.y = clamp(startY, 0, Math.max(0, worldHeight - LOGICAL_HEIGHT));
    this.zoom = 1;
    this.targetZoom = 1;
    this.shakeTrauma = 0;
  }

  startIntroPan(fromX, fromY, duration = 1.6) {
    if (this.reducedMotion) return;
    this.introStartX = clamp(fromX, 0, Math.max(0, this.worldWidth - LOGICAL_WIDTH));
    this.introStartY = clamp(fromY, 0, Math.max(0, this.worldHeight - LOGICAL_HEIGHT));
    this.introPanDuration = duration;
    this.introPanTimer = duration;
  }

  addShake(amount) {
    if (this.reducedMotion) return;
    this.shakeTrauma = clamp(this.shakeTrauma + amount, 0, 1);
  }

  setVictoryZoom(active) {
    this.targetZoom = active && !this.reducedMotion ? 1.12 : 1;
  }

  update(dt, targetX, targetY, velocityX = 0) {
    const lookAhead = clamp(velocityX * 0.22, -90, 90);
    const desiredX = clamp(
      targetX + lookAhead - LOGICAL_WIDTH * 0.42,
      0,
      Math.max(0, this.worldWidth - LOGICAL_WIDTH)
    );
    const desiredY = clamp(
      targetY - LOGICAL_HEIGHT * 0.56,
      0,
      Math.max(0, this.worldHeight - LOGICAL_HEIGHT)
    );

    if (this.introPanTimer > 0) {
      this.introPanTimer = Math.max(0, this.introPanTimer - dt);
      const t = 1 - this.introPanTimer / this.introPanDuration;
      const eased = 1 - Math.pow(1 - t, 3);
      this.x = lerp(this.introStartX, desiredX, eased);
      this.y = lerp(this.introStartY, desiredY, eased);
    } else {
      const followRate = 1 - Math.exp(-7.5 * dt);
      this.x = lerp(this.x, desiredX, followRate);
      this.y = lerp(this.y, desiredY, followRate);
    }

    this.zoom = lerp(this.zoom, this.targetZoom, 1 - Math.exp(-4.5 * dt));

    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.1);
      const mag = this.shakeTrauma * this.shakeTrauma * 14;
      this.shakeOffsetX = (Math.random() * 2 - 1) * mag;
      this.shakeOffsetY = (Math.random() * 2 - 1) * mag;
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }
  }
}
