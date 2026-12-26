/**
 * The geometry behind the Lesson 2-3 animations (TurnSims.js). Plain JavaScript
 * with no React, so it can be tested on its own. cm and degrees; heading 0 =
 * right on screen, positive = counterclockwise (left), y runs down the screen.
 * A pose is {x, y, h}, and x, y is the spot midway between the two wheels,
 * because that is the spot the robot turns about.
 */
import {LS} from './lineFollowCore';
import {NANO_AXLE} from './XrpNano';

const RAD = Math.PI / 180;
const SIZE = LS.robotCm;

/* ---------- Turn to a direction ---------- */

// The same direction as a number from -180 (not included) to 180.
export function wrap(deg) {
  const d = ((deg % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}
export const facing = (turn, dir) => Math.abs(wrap(turn - dir)) < 0.5;

/* ---------- A small miss grows with distance ---------- */

// How far to the side the robot ends up after driving `dist` cm with its
// heading off by `deg` degrees: measured straight across from the planned path.
export const sideMiss = (deg, dist) => dist * Math.sin(deg * RAD);

/* ---------- Plan a route around a box ---------- */

export const FLOOR = {w: 100, h: 64};
export const START = {x: 12, y: 50, h: 0};
export const BOX = {x: 34, y: 24, w: 22, h: 40};
export const ZONE = {x: 70, y: 4, w: 24, h: 24};

export const forward = (p, cm) => ({x: p.x + cm * Math.cos(p.h * RAD), y: p.y - cm * Math.sin(p.h * RAD), h: p.h});

// The four corners of the robot's body for a pose.
export function corners(p) {
  const c = Math.cos(p.h * RAD);
  const s = Math.sin(p.h * RAD);
  return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => {
    const u = (a + NANO_AXLE) * SIZE;
    const v = b * SIZE;
    return [p.x + u * c + v * s, p.y - u * s + v * c];
  });
}

// Do the robot's body and an upright rectangle overlap? (separating axes)
export function touches(p, r) {
  const A = corners(p);
  const B = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
  const c = Math.cos(p.h * RAD);
  const s = Math.sin(p.h * RAD);
  return [[1, 0], [0, 1], [c, -s], [s, c]].every(([ax, ay]) => {
    const a = A.map(([x, y]) => x * ax + y * ay);
    const b = B.map(([x, y]) => x * ax + y * ay);
    return Math.max(...a) > Math.min(...b) && Math.max(...b) > Math.min(...a);
  });
}

export const inside = (p, r) =>
  corners(p).every(([x, y]) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
const onFloor = (p) => p.x > 0 && p.x < FLOOR.w && p.y > 0 && p.y < FLOOR.h;

const LEG_SPEED = 32; // cm/s on screen
const TURN_SPEED = 150; // degrees/s on screen

// steps: [cm, degrees, cm, degrees, cm]
export const newRun = (steps) => ({
  steps, k: 0, done: 0, pose: {...START}, trail: [[START.x, START.y]], result: null,
});

// Move a run on by dt seconds. result: null while it runs, then 'box', 'off',
// 'zone' or 'missed'.
export function runStep(run, dt) {
  let left = dt;
  while (left > 1e-9 && !run.result) {
    if (run.k >= run.steps.length) {
      run.result = inside(run.pose, ZONE) ? 'zone' : 'missed';
      return;
    }
    const isTurn = run.k % 2 === 1;
    const want = run.steps[run.k];
    const speed = isTurn ? TURN_SPEED : LEG_SPEED;
    const todo = Math.abs(want) - run.done;
    const go = Math.min(todo, speed * Math.min(left, 0.02));
    if (todo <= 1e-9) { run.k += 1; run.done = 0; run.trail.push([run.pose.x, run.pose.y]); continue; }
    run.done += go;
    left -= go / speed;
    const d = Math.sign(want) * go;
    run.pose = isTurn ? {...run.pose, h: run.pose.h + d} : forward(run.pose, d);
    if (touches(run.pose, BOX)) run.result = 'box';
    else if (!onFloor(run.pose)) run.result = 'off';
  }
}

export const routeLength = (steps) => steps.filter((_, i) => i % 2 === 0).reduce((a, b) => a + Math.abs(b), 0);
