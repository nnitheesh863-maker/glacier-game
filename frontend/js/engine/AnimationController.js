/**
 * Resolves the mountaineer's active animation state and one-shot action timers.
 */
export class AnimationController {
  constructor() {
    this.state = 'idle';
    this.time = 0;
    this.oneShotTimer = 0;
    this.oneShotDuration = 0;
  }

  playOneShot(state, duration) {
    this.state = state;
    this.oneShotTimer = duration;
    this.oneShotDuration = duration;
    this.time = 0;
  }

  update(dt, player) {
    this.time += dt;

    if (player.dead) {
      this.state = 'death';
      return;
    }
    if (player.victoryPose) {
      this.state = 'victory';
      return;
    }

    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
      if (this.oneShotTimer > 0) return;
    }

    if (!player.grounded) {
      this.state = player.vy < -20 ? 'jump' : 'fall';
      return;
    }

    const speed = Math.abs(player.vx);
    if (speed > 260) {
      this.state = 'run';
    } else if (speed > 18) {
      this.state = 'walk';
    } else {
      this.state = 'idle';
    }
  }
}
