import { FIXED_DT, MAX_FRAME_DT } from '../utils/Constants.js';

/**
 * Fixed-timestep simulation loop with frame-rate tracking and spiral-of-death cap.
 */
export class GameLoop {
  constructor({ update, render, onFps }) {
    this.update = update;
    this.render = render;
    this.onFps = onFps;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.fps = 60;
    this._frames = 0;
    this._fpsTimer = 0;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;
    const rawDt = Math.min((now - this.lastTime) / 1000, MAX_FRAME_DT);
    this.lastTime = now;
    this.accumulator += rawDt;

    this._frames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frames / this._fpsTimer);
      this.onFps?.(this.fps);
      this._frames = 0;
      this._fpsTimer = 0;
    }

    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < 5) {
      this.update(FIXED_DT, rawDt);
      this.accumulator -= FIXED_DT;
      steps += 1;
    }

    const alpha = this.accumulator / FIXED_DT;
    this.render(alpha, rawDt);
    this.rafId = requestAnimationFrame(this._tick);
  }
}
