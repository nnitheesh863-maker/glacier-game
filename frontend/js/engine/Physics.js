import { PHYSICS } from '../utils/Constants.js';
import { clamp } from '../utils/MathUtils.js';

/**
 * Deterministic horizontal acceleration, wind drift, and vertical gravity integrators.
 */
export class Physics {
  static applyHorizontal(body, moveDir, sprinting, windForce, dt) {
    const maxSpeed = sprinting ? PHYSICS.runSpeed : PHYSICS.walkSpeed;
    const accel = body.grounded ? PHYSICS.groundAccel : PHYSICS.airAccel;
    const friction = body.grounded ? PHYSICS.groundFriction : PHYSICS.airDrag;

    if (moveDir !== 0) {
      body.vx += moveDir * accel * dt;
      body.vx = clamp(body.vx, -maxSpeed, maxSpeed);
    } else {
      const drop = friction * dt;
      if (Math.abs(body.vx) <= drop) {
        body.vx = 0;
      } else {
        body.vx -= Math.sign(body.vx) * drop;
      }
    }

    if (windForce !== 0) {
      const airMultiplier = body.grounded ? 0.35 : 0.72;
      body.vx += windForce * airMultiplier * dt;
      body.vx = clamp(body.vx, -(maxSpeed + 120), maxSpeed + 120);
    }
  }

  static applyGravity(body, dt) {
    body.vy = Math.min(PHYSICS.maxFallSpeed, body.vy + PHYSICS.gravity * dt);
  }
}
