import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from '../utils/Constants.js';

/**
 * Offscreen darkness & spotlight masking system.
 * Uses destination-out gradients so areas outside the rotating spotlight cone darken
 * dramatically while preserving readable glacier silhouettes and subtle ambient cues.
 */
export class LightingSystem {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = LOGICAL_WIDTH;
    this.canvas.height = LOGICAL_HEIGHT;
    this.ctx = this.canvas.getContext('2d');
  }

  /** Composite darkness mask with carved headlamp, spotlight, and flash regions. */
  renderLighting(mainCtx, {
    cameraX,
    cameraY,
    ambientDarkness = 0.48,
    spotlights = [],
    player,
    stroboscopes = [],
    exitGate = null,
    flashPulse = 0,
  }) {
    if (ambientDarkness <= 0.04 && spotlights.length === 0 && flashPulse <= 0) return;

    const lctx = this.ctx;
    lctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Effective darkness dips temporarily during a bright stroboscope flash
    const effectiveDarkness = Math.max(0.06, ambientDarkness * (1 - flashPulse * 0.78));
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(4, 14, 26, ${effectiveDarkness.toFixed(3)})`;
    lctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Carve out visible light regions
    lctx.globalCompositeOperation = 'destination-out';

    // Subtle headlamp aura around mountaineer so player never loses orientation
    if (player) {
      const px = player.x + player.w * 0.5 - cameraX;
      const py = player.y + player.h * 0.35 - cameraY;
      const pGrad = lctx.createRadialGradient(px, py, 16, px, py, 155);
      pGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
      pGrad.addColorStop(0.55, 'rgba(255,255,255,0.42)');
      pGrad.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = pGrad;
      lctx.beginPath();
      lctx.arc(px, py, 155, 0, Math.PI * 2);
      lctx.fill();
    }

    // Small safety glow around stroboscope pedestals & exit beacon
    for (const st of stroboscopes) {
      const sx = st.x - cameraX;
      const sy = st.y - cameraY;
      const r = st.activeGlow ? 165 : 95;
      const g = lctx.createRadialGradient(sx, sy, 10, sx, sy, r);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    }

    if (exitGate) {
      const ex = exitGate.x + exitGate.w * 0.5 - cameraX;
      const ey = exitGate.y + exitGate.h * 0.5 - cameraY;
      const eg = lctx.createRadialGradient(ex, ey, 12, ex, ey, 140);
      eg.addColorStop(0, 'rgba(255,255,255,0.82)');
      eg.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = eg;
      lctx.beginPath();
      lctx.arc(ex, ey, 140, 0, Math.PI * 2);
      lctx.fill();
    }

    // Rotating spotlight cones
    for (const sp of spotlights) {
      const ox = sp.x - cameraX;
      const oy = sp.y - cameraY;
      const startAngle = sp.angle - sp.halfSpread;
      const endAngle = sp.angle + sp.halfSpread;
      const grad = lctx.createRadialGradient(ox, oy, 20, ox, oy, sp.range);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.7, 'rgba(255,255,255,0.92)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.moveTo(ox, oy);
      lctx.arc(ox, oy, sp.range, startAngle, endAngle);
      lctx.closePath();
      lctx.fill();
    }

    mainCtx.drawImage(this.canvas, 0, 0);

    // Additive volumetric tint inside spotlight cones and flash pulse
    mainCtx.save();
    mainCtx.globalCompositeOperation = 'screen';
    for (const sp of spotlights) {
      const ox = sp.x - cameraX;
      const oy = sp.y - cameraY;
      const tint = mainCtx.createRadialGradient(ox, oy, 10, ox, oy, sp.range);
      tint.addColorStop(0, 'rgba(104, 225, 242, 0.24)');
      tint.addColorStop(0.65, 'rgba(41, 201, 181, 0.08)');
      tint.addColorStop(1, 'rgba(41, 201, 181, 0)');
      mainCtx.fillStyle = tint;
      mainCtx.beginPath();
      mainCtx.moveTo(ox, oy);
      mainCtx.arc(ox, oy, sp.range, sp.angle - sp.halfSpread, sp.angle + sp.halfSpread);
      mainCtx.closePath();
      mainCtx.fill();
    }

    if (flashPulse > 0.01) {
      mainCtx.fillStyle = `rgba(146, 122, 255, ${(flashPulse * 0.32).toFixed(3)})`;
      mainCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      mainCtx.fillStyle = `rgba(237, 248, 252, ${(flashPulse * 0.22).toFixed(3)})`;
      mainCtx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    mainCtx.restore();
  }
}
