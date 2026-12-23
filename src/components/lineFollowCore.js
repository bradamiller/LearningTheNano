/**
 * The robot model behind the line-following animations (Lessons 4-1 to 4-3).
 * Plain JavaScript with no React, so it can be tested on its own.
 *
 * Everything is in cm and seconds. The robot's position is the middle of its
 * axle, heading h in radians: 0 = right on screen, positive = counterclockwise
 * (screen y grows down, so y -= v sin h).
 *
 * Numbers marked "estimate" come from drawings and XRPLib, not from measuring a
 * production Nano. Tune them once a Nano has been measured.
 */

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The line sensor. From the bottom-plate photo in Lesson 1-1: the sensors look
// down through holes about 0.18 of the robot's width ahead of the axle, left
// and right about 0.28 of its width apart. Not measured on a production Nano.
export const LS = {
  scale: 10, // px per cm, for the Lesson 4-1 dashboard animation
  tapeX: 340,
  tapeCm: 1.9, // 3/4 in electrical tape
  spot: 0.35, // cm: how wide a patch each sensor sees (estimate)
  white: 0.12,
  black: 0.88,
  robotCm: 11.2,
  aheadOfAxle: 0.18,
  gapCm: 0.28 * 11.2,
};

// How dark a sensor reads at distCm from the middle of a line halfWidthCm wide:
// how much of its patch is over the tape, softened at the edges.
export function lineValue(distCm, halfWidthCm, surface = LS) {
  const cover = clamp((halfWidthCm + LS.spot - Math.abs(distCm)) / (2 * LS.spot), 0, 1);
  return surface.white + (surface.black - surface.white) * cover;
}

// The middle of the reading range, where a sensor sits on the line's edge.
export const EDGE = (LS.white + LS.black) / 2;

// The drive. Wheels 0.75 of the robot's width apart (from the Nano drawing).
// Top speed at effort 1 and the motor lag are estimates.
export const DRIVE = {
  trackCm: 0.75 * LS.robotCm,
  topSpeed: 40, // cm/s at effort 1 (estimate)
  lag: 0.12, // s: how long the wheels take to reach a new effort (estimate)
  loopHz: 50, // how often the program reads the sensor and sets the motors
};

// XRPLib's arcade(): left = straight - turn, right = straight + turn, both
// scaled down together if either would go past 1. Positive turn = left.
export function arcade(straight, turn) {
  const s = Math.max(1, Math.abs(straight) + Math.abs(turn));
  return [(straight - turn) / s, (straight + turn) / s];
}

/* ---------- the track ---------- */

// A closed loop through these points (cm), driven counterclockwise on screen.
// One tight left curve, wide curves, and a gentle bend the other way.
const TRACK_POINTS = [
  [20, 40], [24, 22], [40, 12], [62, 14], [80, 10], [98, 16], [106, 32],
  [102, 50], [86, 58], [66, 52], [50, 58], [30, 60],
];

function catmullRom(points, perSeg) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let k = 0; k < perSeg; k++) {
      const t = k / perSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

// Points are listed clockwise on screen; reverse them so the robot drives counterclockwise.
export const TRACK = catmullRom(TRACK_POINTS.slice().reverse(), 40);
export const TRACK_SIZE = {w: 126, h: 70};
export const TRACK_LENGTH = TRACK.reduce((sum, p, i) => {
  const q = TRACK[(i + 1) % TRACK.length];
  return sum + Math.hypot(q[0] - p[0], q[1] - p[1]);
}, 0);

// Distance (cm) from a point to the middle of the tape.
export function distToTrack(x, y, track = TRACK) {
  let best = Infinity;
  for (let i = 0, n = track.length; i < n; i++) {
    const [x1, y1] = track[i];
    const [x2, y2] = track[(i + 1) % n];
    const ex = x2 - x1;
    const ey = y2 - y1;
    const u = clamp(((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey), 0, 1);
    const d = Math.hypot(x - x1 - u * ex, y - y1 - u * ey);
    if (d < best) best = d;
  }
  return best;
}

// Where each line sensor looks down, for a robot at (x, y, h).
export function sensorPoints(w) {
  const ahead = LS.robotCm * LS.aheadOfAxle;
  const side = LS.gapCm / 2;
  const c = Math.cos(w.h);
  const s = Math.sin(w.h);
  // forward is (c, -s) on screen; the robot's left is (-s, -c)
  return {
    left: {x: w.x + ahead * c - side * s, y: w.y - ahead * s - side * c},
    right: {x: w.x + ahead * c + side * s, y: w.y - ahead * s + side * c},
  };
}

export function readSensors(w, track = TRACK, tapeCm = LS.tapeCm, surface = LS) {
  const p = sensorPoints(w);
  return {
    left: lineValue(distToTrack(p.left.x, p.left.y, track), tapeCm / 2, surface),
    right: lineValue(distToTrack(p.right.x, p.right.y, track), tapeCm / 2, surface),
    points: p,
  };
}

/* ---------- the program ---------- */

// mode 'one': error = left - setpoint. mode 'two': error = left - right.
export function controller(mode, reading, gain, setpoint = EDGE) {
  const error = mode === 'one' ? reading.left - setpoint : reading.left - reading.right;
  return {error, turn: error * gain};
}

// A robot placed on the track at its first point, facing along it. For one
// sensor, the left sensor sits on the line's left (inner) edge; for two, the
// line runs between the sensors.
export function startPose(mode, track = TRACK, tapeCm = LS.tapeCm) {
  const [x1, y1] = track[0];
  const [x2, y2] = track[1];
  const h = Math.atan2(-(y2 - y1), x2 - x1);
  // left of travel is (-sin h, -cos h); shift so the chosen point sits where we want
  const leftX = -Math.sin(h);
  const leftY = -Math.cos(h);
  const shift = mode === 'one' ? LS.gapCm / 2 - tapeCm / 2 : 0; // axle this far to the right of the tape's middle
  const ahead = LS.robotCm * LS.aheadOfAxle;
  return {
    x: x1 - leftX * shift - ahead * Math.cos(h),
    y: y1 - leftY * shift + ahead * Math.sin(h),
    h,
  };
}

export function newRobot(mode, track = TRACK, tapeCm = LS.tapeCm) {
  const p = startPose(mode, track, tapeCm);
  const w = {
    ...p, vl: 0, vr: 0, el: 0, er: 0, t: 0, nextLoop: 0,
    error: 0, turn: 0, reading: {left: LS.white, right: LS.white},
    whiteTime: 0, lost: false, dist: 0,
  };
  // Show what the sensors read where the robot starts, before it runs.
  const r = readSensors(w, track, tapeCm, LS);
  w.reading = {left: r.left, right: r.right};
  w.error = controller(mode, w.reading, 1).error;
  return w;
}

// Move the robot dt seconds. The program runs at DRIVE.loopHz; between runs
// the wheels keep the last efforts and catch up to them with a short lag.
export function step(w, dt, {mode, gain, straight, setpoint = EDGE, track = TRACK, tapeCm = LS.tapeCm, surface = LS}) {
  if (w.lost) return w;
  w.t += dt;
  if (w.t >= w.nextLoop) {
    w.nextLoop = w.t + 1 / DRIVE.loopHz;
    const r = readSensors(w, track, tapeCm, surface);
    w.reading = {left: r.left, right: r.right};
    const c = controller(mode, w.reading, gain, setpoint);
    w.error = c.error;
    w.turn = c.turn;
    [w.el, w.er] = arcade(straight, c.turn);
  }
  const k = 1 - Math.exp(-dt / DRIVE.lag);
  w.vl += (w.el * DRIVE.topSpeed - w.vl) * k;
  w.vr += (w.er * DRIVE.topSpeed - w.vr) * k;
  const v = (w.vl + w.vr) / 2;
  const om = (w.vr - w.vl) / DRIVE.trackCm;
  w.h += om * dt;
  w.x += v * Math.cos(w.h) * dt;
  w.y -= v * Math.sin(w.h) * dt;
  w.dist += Math.abs(v) * dt;
  // Lost: both sensors on white and the robot well away from the tape.
  const p = sensorPoints(w);
  const far = Math.min(distToTrack(p.left.x, p.left.y, track), distToTrack(p.right.x, p.right.y, track));
  w.whiteTime = far > tapeCm / 2 + 2 ? w.whiteTime + dt : 0;
  if (w.whiteTime > 0.6 || w.x < -10 || w.y < -10 || w.x > TRACK_SIZE.w + 10 || w.y > TRACK_SIZE.h + 10) w.lost = true;
  return w;
}
