export const TAU = Math.PI * 2;

/**
 * Constrain a numeric value to the inclusive range [min, max].
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Linearly interpolate between a and b using factor t.
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Hermite interpolation smoothly clamped between edge0 and edge1.
 */
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Normalize an angle into [0, 2*PI).
 */
export function normalizeAngle(angle) {
  const mod = angle % TAU;
  return mod < 0 ? mod + TAU : mod;
}

/**
 * Shortest signed angular difference from a to b in [-PI, PI].
 */
export function shortestAngleDiff(a, b) {
  let diff = normalizeAngle(b - a);
  if (diff > Math.PI) diff -= TAU;
  return diff;
}

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function distanceSq(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

/**
 * Checks if point (px, py) lies within a circular light cone.
 */
export function isPointInCone(px, py, originX, originY, coneAngle, halfSpread, maxRange) {
  const dx = px - originX;
  const dy = py - originY;
  const dist2 = dx * dx + dy * dy;
  if (dist2 > maxRange * maxRange) return false;
  if (dist2 < 16) return true;
  const angleToPoint = Math.atan2(dy, dx);
  return Math.abs(shortestAngleDiff(coneAngle, angleToPoint)) <= halfSpread;
}
