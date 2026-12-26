/**
 * What a driver's controls become, for the Lesson 6-1 animation (KeysSim.js).
 * Plain JavaScript with no React, so it can be tested on its own.
 *
 * The keys are the ones XRPCode sends when no gamepad is connected
 * (Open-STEM/XRPWeb, src/managers/joystickmgr.ts): W and S are the left stick's
 * Y1, A and D are its X1. A key is all or nothing: 1, −1 or 0.
 */

// held: an object like {KeyW: true}
export const keysToStick = (held) => ({
  y1: (held.KeyW ? 1 : 0) - (held.KeyS ? 1 : 0),
  x1: (held.KeyA ? 1 : 0) - (held.KeyD ? 1 : 0),
});

// XRPLib's arcade() as of 2026 (differential_drive.py). It differs a little from
// arcade() in lineFollowCore.js, which the earlier lessons' animations use:
// when both numbers are big it scales them down more gently, and in reverse it
// flips the turn, so the back of the robot goes the way you push.
export function arcadeNow(straight, turn) {
  if (!straight && !turn) return [0, 0];
  const t = straight < 0 ? -turn : turn;
  const scale = Math.max(Math.abs(straight), Math.abs(t)) / (Math.abs(straight) + Math.abs(t));
  return [(straight - t) * scale, (straight + t) * scale];
}
