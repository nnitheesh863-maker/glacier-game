import { PALETTE, TIMING_GRADES } from '../utils/Constants.js';

/**
 * Drives spotlights, stroboscope pulses, gear synchronization, and bridge locks.
 */
export class PuzzleManager {
  constructor(eventBus, audio, particles, scoreManager) {
    this.eventBus = eventBus;
    this.audio = audio;
    this.particles = particles;
    this.scoreManager = scoreManager;
    this._lastPromptText = null;
    this._lastStrobeReady = null;
    this._lastBridgePct = -1;
  }

  reset() {
    this._lastPromptText = null;
    this._lastStrobeReady = null;
    this._lastBridgePct = -1;
  }

  update(dt, scene, player, input, camera) {
    // 1. Update spotlights & compute spotlight visibility on gears/stroboscopes
    for (const sp of scene.spotlights) {
      sp.update(dt);
    }

    const hasSpotlights = scene.spotlights.length > 0;
    for (const gear of scene.gears) {
      if (gear.requireSpotlight && hasSpotlights) {
        gear.litBySpotlight = scene.spotlights.some((sp) => sp.containsPoint(gear.x, gear.y));
      } else {
        gear.litBySpotlight = true;
      }
      gear.update(dt);
    }

    for (const strobe of scene.stroboscopes) {
      if (strobe.requireSpotlight && hasSpotlights) {
        strobe.litBySpotlight = scene.spotlights.some((sp) => sp.containsPoint(strobe.x, strobe.y - 24));
      } else {
        strobe.litBySpotlight = true;
      }
      strobe.update(dt, scene.gears);
    }

    // 2. Check proximity to stroboscopes
    const nearbyStrobe = scene.stroboscopes.find((s) => s.isPlayerInRange(player)) || null;
    let promptText = null;
    if (nearbyStrobe) {
      const linked = scene.gears.filter((g) => nearbyStrobe.gearIds.includes(g.id));
      const waitingLight = linked.some((g) => g.requireSpotlight && !g.litBySpotlight) || !nearbyStrobe.litBySpotlight;
      const anyNearWindow = linked.some((g) => !g.frozen && g.isNearSafeWindow());
      if (waitingLight) {
        promptText = 'Wait for Spotlight Cone before Flashing';
      } else if (!nearbyStrobe.isReady()) {
        promptText = 'Stroboscope Recharging...';
      } else if (anyNearWindow) {
        promptText = 'NOW! Press F or Tap ⚡ FLASH!';
      } else {
        promptText = 'Wait for Amber Pointer → Cyan Arc, then Flash';
      }
    }

    if (promptText !== this._lastPromptText) {
      this._lastPromptText = promptText;
      this.eventBus.emit('hud:prompt', { text: promptText, key: 'F' });
    }

    // 3. Emit stroboscope readiness to HUD only when changed noticeably
    const focusStrobe = nearbyStrobe || scene.stroboscopes[0] || null;
    if (focusStrobe) {
      const chargePct = focusStrobe.cooldown > 0
        ? 1 - focusStrobe.cooldownRemaining / focusStrobe.cooldown
        : 1;
      const quantized = Math.round(chargePct * 20) / 20;
      if (quantized !== this._lastStrobePct || focusStrobe.isReady() !== this._lastStrobeReady) {
        this._lastStrobePct = quantized;
        this._lastStrobeReady = focusStrobe.isReady();
        this.eventBus.emit('hud:strobe', {
          ready: focusStrobe.isReady(),
          charge: chargePct,
        });
      }
    }

    // 4. Handle player flash trigger
    if (input.wasFlashPressed() && nearbyStrobe) {
      player.anim.playOneShot('flash', 0.28);
      const result = nearbyStrobe.trigger(scene.gears);
      if (result.triggered) {
        this.audio.playFlash(result.grade);
        this.scoreManager.recordFlash(result.grade);

        if (result.grade === TIMING_GRADES.PERFECT || result.grade === TIMING_GRADES.GOOD) {
          scene.flashPulse = result.grade === TIMING_GRADES.PERFECT ? 1.0 : 0.65;
          camera.addShake(result.grade === TIMING_GRADES.PERFECT ? 0.42 : 0.24);
          this.particles.spawnShockwave({
            x: nearbyStrobe.x,
            y: nearbyStrobe.y - 28,
            maxRadius: result.grade === TIMING_GRADES.PERFECT ? 280 : 190,
            color: result.grade === TIMING_GRADES.PERFECT ? PALETTE.auroraViolet : PALETTE.auroraTeal,
          });
          for (const g of result.gears || []) {
            this.particles.emitBurst(g.x, g.y, 16, PALETTE.auroraTeal, 180);
          }
          this.audio.playBridgeLock();
          const sec = (result.gears?.[0]?.freezeRemaining ?? 5).toFixed(1);
          this.eventBus.emit('hud:feedback', {
            grade: result.grade,
            detail: result.grade === TIMING_GRADES.PERFECT
              ? `Perfect synchronization! Bridge locked ${sec}s`
              : `Good lock! Bridge active ${sec}s`,
          });
          this.eventBus.emit('hud:objective', {
            text: `Bridge locked (${sec}s)! Cross right into the glowing mountain portal →`,
          });
          this.eventBus.emit('puzzle:flash', { grade: result.grade, levelId: scene.id });
        } else {
          camera.addShake(0.18);
          this.particles.emitBurst(nearbyStrobe.x, nearbyStrobe.y - 28, 10, PALETTE.dangerRed, 130);
          const detail = result.reason === 'DARKNESS' || result.reason === 'GEAR_UNLIT'
            ? 'Gear obscured in darkness — wait for the spotlight!'
            : 'Shutter misaligned with safe gap — watch the cyan notch!';
          this.eventBus.emit('hud:feedback', {
            grade: TIMING_GRADES.MISS,
            detail,
          });
        }
      }
    }

    // 5. Update bridges & emit active bridge countdown timer
    let activeBridge = null;
    for (const bridge of scene.bridges) {
      bridge.update(dt, scene.gears, scene.bridges);
      if (bridge.remainingTime > 0 && (!activeBridge || bridge.remainingTime < activeBridge.remainingTime)) {
        activeBridge = bridge;
      }
    }

    if (activeBridge) {
      const pct = activeBridge.maxDuration > 0
        ? Math.max(0, Math.min(1, activeBridge.remainingTime / activeBridge.maxDuration))
        : 0;
      const quantized = Math.round(pct * 50);
      if (quantized !== this._lastBridgePct) {
        this._lastBridgePct = quantized;
        this.eventBus.emit('hud:bridgeTimer', {
          active: true,
          remaining: activeBridge.remainingTime,
          ratio: pct,
        });
      }
    } else if (this._lastBridgePct !== -1) {
      this._lastBridgePct = -1;
      this.eventBus.emit('hud:bridgeTimer', { active: false, remaining: 0, ratio: 0 });
    }
  }
}
