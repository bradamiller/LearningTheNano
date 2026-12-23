/**
 * The robot model behind the driving animation in Lesson 2-1 (DriveSims.js) and
 * the stopping animation in Lesson 3-1 (StopAtWallSim). Plain JavaScript with no
 * React, so it can be tested on its own. cm, seconds and radians; heading 0 =
 * right on screen, positive = counterclockwise.
 *
 * Top speed and motor lag come from lineFollowCore.js and are estimates until a
 * production Nano is measured.
 */
import {DRIVE, arcade, clamp} from './lineFollowCore';

export const newDrive = (x = 0, y = 0, h = 0) => ({x, y, h, vl: 0, vr: 0, spinL: 0, spinR: 0, t: 0});

// Move for h seconds with these wheel efforts (-1 to 1).
export function drive(w, dt, left, right) {
  w.vl += ((DRIVE.topSpeed * left - w.vl) * dt) / DRIVE.lag;
  w.vr += ((DRIVE.topSpeed * right - w.vr) * dt) / DRIVE.lag;
  const v = (w.vl + w.vr) / 2;
  const om = (w.vr - w.vl) / DRIVE.trackCm;
  const mid = w.h + (om * dt) / 2;
  w.x += v * Math.cos(mid) * dt;
  w.y -= v * Math.sin(mid) * dt;
  w.h += om * dt;
  w.spinL += w.vl * dt;
  w.spinR += w.vr * dt;
  w.t += dt;
}

// The move that a pair of wheel efforts makes.
export function moveName(left, right) {
  const e = 0.005;
  const l = Math.abs(left) < e ? 0 : left;
  const r = Math.abs(right) < e ? 0 : right;
  if (!l && !r) return 'stopped';
  if (Math.abs(l - r) < e) return l > 0 ? 'forward' : 'backward';
  if (Math.abs(l + r) < e) return r > 0 ? 'spin-left' : 'spin-right';
  if (!l || !r) return 'pivot';
  if (l > 0 && r > 0) return r > l ? 'curve-left' : 'curve-right';
  if (l < 0 && r < 0) return 'curve-back';
  return r > l ? 'turn-left' : 'turn-right';
}

export const MOVES = {
  stopped: 'Stopped',
  forward: 'Straight forward',
  backward: 'Straight backward',
  'spin-left': 'Spinning in place, to the left',
  'spin-right': 'Spinning in place, to the right',
  pivot: 'Swinging around the stopped wheel',
  'curve-left': 'Curving left',
  'curve-right': 'Curving right',
  'curve-back': 'Curving backward',
  'turn-left': 'Turning left very tightly',
  'turn-right': 'Turning right very tightly',
};

/* ---------- Drive a circle: steady efforts make a circle ---------- */

// How far across the circle is (cm), measured from the middle of the robot.
// 0 = spinning in place, Infinity = straight. Only the ratio of the two efforts
// matters: 0.3 and 0.5 make the same circle as 0.6 and 1.
export function circleAcross(left, right) {
  if (Math.abs(right - left) < 0.005) return Infinity;
  return Math.abs((DRIVE.trackCm * (left + right)) / (right - left));
}

// The three circles to match in Lesson 2-1 (cm across). Each can be made with
// the sliders' steps of 0.1. A try within 10% counts.
export const CIRCLES = [
  {name: 'Small', across: 20},
  {name: 'Medium', across: 34},
  {name: 'Large', across: 76},
];
export const circleMatch = (across) => CIRCLES.findIndex((c) => Math.abs(across - c.across) <= 0.1 * c.across);

/* ---------- Stop at a wall: Repeat until Distance < limit, then Stop motors ---------- */

export const WALL = {
  start: 100, // cm from the wall
  sample: 0.06, // s between rangefinder readings (estimate)
  delay: 0.05, // s: how old a reading is when the program sees it (estimate)
  lag: 0.15, // s: how long the wheels take to slow down after Stop motors (estimate)
};

export const newWallRun = (effort, limit) => ({
  effort, limit, d: WALL.start, v: 0, t: 0, next: 0, q: [], seen: WALL.start, sawAt: null, done: false,
});

export function wallStep(w, dt) {
  if (w.done) return;
  if (w.t >= w.next) { w.q.push([w.t, w.d]); w.next += WALL.sample; }
  while (w.q.length && w.q[0][0] <= w.t - WALL.delay) w.seen = w.q.shift()[1];
  if (w.sawAt === null && w.seen < w.limit) w.sawAt = w.d;
  const target = w.sawAt === null ? DRIVE.topSpeed * w.effort : 0;
  w.v += ((target - w.v) * dt) / WALL.lag;
  w.d -= w.v * dt;
  w.t += dt;
  if (w.d <= 0) { w.d = 0; w.v = 0; w.done = true; w.hit = true; }
  if (w.sawAt !== null && w.v < 0.2) { w.v = 0; w.done = true; }
}

export {arcade, clamp};
