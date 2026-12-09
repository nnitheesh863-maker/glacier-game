import { rectsOverlap } from '../utils/MathUtils.js';

/**
 * Evaluates oscillating wind gusts, crumbling snow cornices, and icicle impacts.
 */
export class HazardManager {
  constructor(audio, particles) {
    this.audio = audio;
    this.particles = particles;
    this._windClock = 0;
  }

  reset() {
    this._windClock = 0;
  }

  getActiveWindForce(scene, dt) {
    this._windClock += dt;
    if (!scene.wind || scene.wind.baseForce === 0) return 0;
    const gust = Math.sin(this._windClock * (scene.wind.frequency ?? 0.9)) * (scene.wind.gustVariance ?? 45);
    return scene.wind.baseForce + gust;
  }

  update(dt, scene, player, solids) {
    // Check if player is standing on a crumbling cornice ledge
    const feetBox = {
      x: player.x + 2,
      y: player.y + player.h,
      w: player.w - 4,
      h: 4,
    };

    for (const cornice of scene.cornices) {
      if (cornice.mode === 'ledge' && player.grounded) {
        const solid = cornice.getSolidRect();
        if (solid && rectsOverlap(feetBox, solid)) {
          if (cornice.triggerWarning()) {
            this.audio.playIceCrack();
          }
        }
      }
      cornice.update(dt, this.particles, this.audio);

      const hazard = cornice.getHazardRect();
      if (hazard && rectsOverlap(player.getBounds(), hazard)) {
        return { hit: true, reason: 'Crushed by a shearing snow cornice' };
      }
    }

    for (const ice of scene.fallingIce) {
      ice.update(dt, player, solids, this.particles, this.audio);
      const hRect = ice.getHazardRect();
      if (hRect && rectsOverlap(player.getBounds(), hRect)) {
        return { hit: true, reason: 'Struck by falling glacier ice' };
      }
    }

    return { hit: false };
  }
}
