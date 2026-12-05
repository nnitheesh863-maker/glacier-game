import { rectsOverlap } from '../utils/MathUtils.js';

export class CollisionManager {
  /**
   * Resolves player AABB movement against solid platforms, active bridges, and intact unstable ledges.
   */
  static moveAndCollide(player, solids, dt) {
    const wasGrounded = player.grounded;
    player.grounded = false;

    // Horizontal step
    player.x += player.vx * dt;
    const boxX = player.getBounds();
    for (const s of solids) {
      if (s.oneWay) continue;
      if (rectsOverlap(boxX, s)) {
        if (player.vx > 0) {
          player.x = s.x - player.w;
        } else if (player.vx < 0) {
          player.x = s.x + s.w;
        }
        player.vx = 0;
        boxX.x = player.x;
      }
    }

    // Clamp to world horizontal boundaries
    if (player.x < 12) {
      player.x = 12;
      player.vx = 0;
    }

    // Vertical step
    const prevBottom = player.y + player.h;
    player.y += player.vy * dt;
    const boxY = player.getBounds();

    for (const s of solids) {
      if (!rectsOverlap(boxY, s)) continue;

      if (s.oneWay) {
        if (player.vy >= 0 && prevBottom <= s.y + 10) {
          player.y = s.y - player.h;
          player.vy = 0;
          player.grounded = true;
          boxY.y = player.y;
        }
        continue;
      }

      if (player.vy > 0) {
        player.y = s.y - player.h;
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
      }
      boxY.y = player.y;
    }

    return { landedNow: !wasGrounded && player.grounded };
  }
}
