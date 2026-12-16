import React from 'react';
import {XrpNanoTop} from './XrpNano';

/**
 * Interactive sensor animations for Lessons 3-1 (rangefinder) and 4-1 (line
 * sensor). Pure React + SVG, no images, so they work offline and print as a
 * still picture.
 *
 *   <RangefinderDashboardSim />   move a box in front of the robot, watch the reading
 *   <LineSensorDashboardSim />    slide the robot across a line, watch both readings
 *   <SensorRoamSim sensor="range" />  run the lesson's programs: stop, turn around, random turns
 *   <SensorRoamSim sensor="line" />   the same three programs inside a circle of tape
 *
 * Numbers are examples, chosen to look like the XRPCode dashboard; a real
 * robot's readings will differ a little. Sizes are to scale for the Nano
 * (about 11 cm square).
 */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rad = (d) => (d * Math.PI) / 180;

/* ---------- shared pieces ---------- */

function useVisible(ref) {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {threshold: 0.05});
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}

// Calls fn(dtSeconds) every animation frame while `on` is true.
function useFrame(on, fn) {
  const fnRef = React.useRef(fn);
  fnRef.current = fn;
  React.useEffect(() => {
    if (!on) return undefined;
    let id;
    let last = null;
    const tick = (t) => {
      const dt = last === null ? 0 : Math.min(0.05, (t - last) / 1000);
      last = t;
      fnRef.current(dt);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
}

// A small line graph of recent readings, like the dashboard's Graph view.
function Sparkline({series, min, max, threshold, colors, width = 220, height = 70}) {
  const n = 120;
  const toY = (v) => height - 4 - ((clamp(v, min, max) - min) / (max - min)) * (height - 8);
  return (
    <svg className="sim__spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <rect x="0" y="0" width={width} height={height} rx="6" className="sim__sparkBg" />
      {threshold !== undefined && (
        <line x1="0" x2={width} y1={toY(threshold)} y2={toY(threshold)} className="sim__sparkThreshold" />
      )}
      {series.map((s, k) => {
        const pts = s.slice(-n).map((v, i, arr) => `${(width * (i + n - arr.length)) / (n - 1)},${toY(v)}`);
        return pts.length > 1 ? (
          <polyline key={k} points={pts.join(' ')} fill="none" stroke={colors[k]} strokeWidth="2" />
        ) : null;
      })}
    </svg>
  );
}

// The Nano seen from above, facing +x, centred on 0,0. size = body width in px.
export function NanoTop({size, eyes = false, sensors = null, ghost = false}) {
  const h = size / 2;
  const wheelW = size * 0.5;
  const wheelT = size * 0.14;
  return (
    <g opacity={ghost ? 0.55 : 1}>
      <rect x={-wheelW / 2} y={-h - wheelT * 0.6} width={wheelW} height={wheelT} rx={wheelT / 3} fill="#2b2f33" />
      <rect x={-wheelW / 2} y={h - wheelT * 0.4} width={wheelW} height={wheelT} rx={wheelT / 3} fill="#2b2f33" />
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.16} fill="#f08a24" stroke="#b85f0e" strokeWidth={Math.max(1, size * 0.03)} />
      <rect x={-h * 0.55} y={-h * 0.55} width={size * 0.55} height={size * 0.55} rx={size * 0.05} fill="#1f3b5c" opacity="0.85" />
      {eyes && (
        <g>
          <rect x={h - size * 0.06} y={-h * 0.62} width={size * 0.16} height={size * 0.62} rx={size * 0.04} fill="#3c4247" />
          <circle cx={h + size * 0.04} cy={-h * 0.33} r={size * 0.1} fill="#cfd4d8" stroke="#3c4247" />
          <circle cx={h + size * 0.04} cy={h * 0.33} r={size * 0.1} fill="#cfd4d8" stroke="#3c4247" />
        </g>
      )}
      {sensors && sensors.map((s, i) => (
        <g key={i}>
          <rect x={s.x - size * 0.06} y={s.y - size * 0.06} width={size * 0.12} height={size * 0.12} rx={size * 0.02}
                fill={s.color} stroke="#fff" strokeWidth={Math.max(1, size * 0.02)} />
        </g>
      ))}
      <path d={`M ${-h * 0.2} ${-h * 0.18} L ${h * 0.35} 0 L ${-h * 0.2} ${h * 0.18} Z`} fill="#ffffff" opacity="0.9" />
    </g>
  );
}

/* ---------- Rangefinder: move the box ---------- */

const RF = {
  scale: 4.2, // px per cm
  sensorX: 150,
  floorY: 205,
  sensorY: 168,
  min: 3,
  max: 115,
  paperCm: 27.9, // 11 inches
};

export function RangefinderDashboardSim() {
  const wrap = React.useRef(null);
  const svg = React.useRef(null);
  const visible = useVisible(wrap);
  const [cm, setCm] = React.useState(60);
  const [present, setPresent] = React.useState(true);
  const [t, setT] = React.useState(0);
  const hist = React.useRef([]);
  const acc = React.useRef(0);
  const drag = React.useRef(false);

  const reading = present ? cm + 0.25 * Math.sin(t * 7.3) + 0.15 * Math.sin(t * 13.1) : 65535;

  useFrame(visible, (dt) => {
    setT((v) => v + dt);
    acc.current += dt;
    if (acc.current >= 0.05) { // 20 readings a second, like the dashboard
      acc.current = 0;
      hist.current.push(present ? reading : 140);
      if (hist.current.length > 200) hist.current.shift();
    }
  });

  const boxX = RF.sensorX + cm * RF.scale;
  const toCm = (clientX) => {
    const r = svg.current.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * 680;
    return clamp(Math.round((x - RF.sensorX) / RF.scale), RF.min, RF.max);
  };

  // Sound pulses: out to the box, back to the robot, every 1.2 s (slowed way down).
  const period = 1.2;
  const pulses = [];
  for (let k = 0; k < 2; k++) {
    const ph = ((t + k * period * 0.5) % period) / period;
    const span = present ? boxX - RF.sensorX - 4 : 560;
    const goOut = present ? ph < 0.5 : true;
    const f = present ? (goOut ? ph / 0.5 : 1 - (ph - 0.5) / 0.5) : ph;
    const x = RF.sensorX + 6 + f * span;
    if (x < 676) pulses.push({x, back: !goOut, op: present ? 0.9 : 1 - ph});
  }

  return (
    <figure className="sim" ref={wrap}>
      <div className="sim__stage">
        <svg ref={svg} viewBox="0 0 680 270" className="sim__svg" role="img"
             aria-label="A side view of the robot with a box in front of it. Sound pulses travel from the rangefinder to the box and back. A slider moves the box; the reading beside it changes with the distance."
             onPointerMove={(e) => { if (drag.current && present) setCm(toCm(e.clientX)); }}
             onPointerUp={() => { drag.current = false; }}
             onPointerLeave={() => { drag.current = false; }}>
          <rect x="0" y="0" width="680" height="270" className="sim__bg" />
          <rect x="0" y={RF.floorY} width="680" height="65" className="sim__floor" />
          {/* ruler */}
          {Array.from({length: 12}, (_, i) => i * 10).map((c) => (
            <g key={c}>
              <line x1={RF.sensorX + c * RF.scale} x2={RF.sensorX + c * RF.scale} y1={RF.floorY + 6} y2={RF.floorY + (c % 50 === 0 ? 20 : 14)} className="sim__tick" />
              {c % 20 === 0 && <text x={RF.sensorX + c * RF.scale} y={RF.floorY + 34} className="sim__small" textAnchor="middle">{c} cm</text>}
            </g>
          ))}
          <rect x={RF.sensorX} y={RF.floorY + 42} width={RF.paperCm * RF.scale} height="14" rx="2" className="sim__paper" />
          <text x={RF.sensorX + (RF.paperCm * RF.scale) / 2} y={RF.floorY + 53} className="sim__tiny" textAnchor="middle">11 in sheet = 28 cm</text>

          {/* robot, side view */}
          <g>
            <rect x="72" y="150" width="76" height="40" rx="8" fill="#f08a24" stroke="#b85f0e" strokeWidth="2" />
            <circle cx="92" cy="190" r="15" fill="#2b2f33" /><circle cx="92" cy="190" r="5" fill="#8a9096" />
            <circle cx="132" cy="196" r="8" fill="#2b2f33" />
            <rect x="140" y="156" width="12" height="26" rx="3" fill="#3c4247" />
            <circle cx="153" cy="162" r="6" fill="#cfd4d8" stroke="#3c4247" />
            <circle cx="153" cy="176" r="6" fill="#cfd4d8" stroke="#3c4247" />
            <text x="110" y="140" className="sim__small" textAnchor="middle">rangefinder →</text>
          </g>

          {/* sound pulses */}
          {pulses.map((p, i) => (
            <path key={i} d={p.back
              ? `M ${p.x + 6} ${RF.sensorY - 16} Q ${p.x - 6} ${RF.sensorY} ${p.x + 6} ${RF.sensorY + 16}`
              : `M ${p.x - 6} ${RF.sensorY - 16} Q ${p.x + 6} ${RF.sensorY} ${p.x - 6} ${RF.sensorY + 16}`}
              className={p.back ? 'sim__echo' : 'sim__ping'} opacity={p.op} />
          ))}

          {/* the box */}
          {present ? (
            <g style={{cursor: 'ew-resize'}} onPointerDown={(e) => { drag.current = true; e.currentTarget.ownerSVGElement.setPointerCapture?.(e.pointerId); }}>
              <rect x={boxX} y="110" width="46" height={RF.floorY - 110} rx="3" fill="#c8a06a" stroke="#8b6b3e" strokeWidth="2" />
              <path d={`M ${boxX} 140 h 46`} stroke="#8b6b3e" strokeWidth="2" />
              <text x={boxX + 23} y="100" className="sim__small" textAnchor="middle">drag me</text>
              <line x1={RF.sensorX} x2={boxX} y1="124" y2="124" className="sim__dim" />
              <text x={(RF.sensorX + boxX) / 2} y="118" className="sim__label" textAnchor="middle">{cm} cm</text>
            </g>
          ) : (
            <text x="470" y="150" className="sim__label" textAnchor="middle">No box: the sound never comes back</text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">Dashboard · Rangefinder</div>
          <div className="sim__dashValue">
            <span className="sim__dashKey">Distance</span>
            <span className="sim__dashNum">{present ? reading.toFixed(1) : '65535.0'}</span>
            <span className="sim__dashUnit">cm</span>
          </div>
          <Sparkline series={[hist.current]} min={0} max={140} threshold={28} colors={['#10b981']} />
        </div>
        <div className="sim__controls">
          <label className="sim__slider">
            Move the box
            <input type="range" min={RF.min} max={RF.max} value={cm} disabled={!present}
                   onChange={(e) => setCm(Number(e.target.value))} />
          </label>
          <button type="button" className="sim__btn" onClick={() => setPresent((p) => !p)}>
            {present ? 'Take the box away' : 'Put the box back'}
          </button>
          <p className="sim__note">
            {present
              ? 'Each ping goes out to the box and echoes back. Farther box, longer trip, bigger number.'
              : 'Nothing to bounce off, so no echo. The rangefinder reports a giant number: 65535.'}
          </p>
        </div>
      </div>
    </figure>
  );
}

/* ---------- Line sensor: slide across the tape ---------- */

const LS = {
  scale: 10, // px per cm
  tapeX: 340,
  tapeCm: 1.9,
  spot: 0.35, // cm: how wide a patch each sensor sees
  white: 0.12,
  black: 0.88,
  // From the bottom-plate photo in Lesson 1-1: the sensors look down through
  // holes about 0.18 of the robot's width ahead of the axle, left and right
  // about 0.28 of its width apart. Not measured on a production Nano.
  robotCm: 11.2,
  aheadOfAxle: 0.18,
  gapCm: 0.28 * 11.2,
};

function lineValue(distCm, halfWidthCm) {
  // How much of the sensor's patch is over the tape, softened at the edges.
  const cover = clamp((halfWidthCm + LS.spot - Math.abs(distCm)) / (2 * LS.spot), 0, 1);
  return LS.white + (LS.black - LS.white) * cover;
}

export function LineSensorDashboardSim() {
  const wrap = React.useRef(null);
  const svg = React.useRef(null);
  const visible = useVisible(wrap);
  const [x, setX] = React.useState(200); // robot centre, px
  const [t, setT] = React.useState(0);
  const histL = React.useRef([]);
  const histR = React.useRef([]);
  const acc = React.useRef(0);
  const drag = React.useRef(null);

  const half = LS.tapeCm / 2;
  // Facing up the page: the robot's left is toward smaller x.
  const lx = x - (LS.gapCm / 2) * LS.scale;
  const rx = x + (LS.gapCm / 2) * LS.scale;
  const noise = (k) => 0.006 * Math.sin(t * (9 + k) + k);
  const left = lineValue((lx - LS.tapeX) / LS.scale, half) + noise(1);
  const right = lineValue((rx - LS.tapeX) / LS.scale, half) + noise(2);

  useFrame(visible, (dt) => {
    setT((v) => v + dt);
    acc.current += dt;
    if (acc.current >= 0.05) {
      acc.current = 0;
      histL.current.push(left);
      histR.current.push(right);
      if (histL.current.length > 200) { histL.current.shift(); histR.current.shift(); }
    }
  });

  const toX = (clientX) => {
    const r = svg.current.getBoundingClientRect();
    return clamp(((clientX - r.left) / r.width) * 680, 120, 560);
  };
  const size = LS.robotCm * LS.scale;
  const axleY = 130 + size * 0.22; // keeps the robot's body centred on the stage
  const sy = axleY - size * LS.aheadOfAxle; // where the sensors look down

  return (
    <figure className="sim" ref={wrap}>
      <div className="sim__stage">
        <svg ref={svg} viewBox="0 0 680 260" className="sim__svg" role="img"
             aria-label="The robot seen from above, with its two line sensors marked under the front. A strip of black tape runs up the middle. Slide the robot left and right; the left and right readings rise from about 0.1 on white to about 0.9 on the tape, one sensor at a time."
             onPointerMove={(e) => { if (drag.current) setX(toX(e.clientX) - drag.current); }}
             onPointerUp={() => { drag.current = null; }}
             onPointerLeave={() => { drag.current = null; }}>
          <rect x="0" y="0" width="680" height="260" fill="#fbfbf8" />
          <rect x={LS.tapeX - half * LS.scale} y="0" width={LS.tapeCm * LS.scale} height="260" fill="#151515" />
          <text x={LS.tapeX + 16} y="248" className="sim__small">black tape</text>
          <text x="20" y="248" className="sim__small">white</text>
          <g transform={`translate(${x} ${axleY}) rotate(-90)`} style={{cursor: 'grab'}}
             onPointerDown={(e) => { drag.current = toX(e.clientX) - x; e.currentTarget.ownerSVGElement.setPointerCapture?.(e.pointerId); }}>
            <g opacity="0.6">
              <XrpNanoTop size={size} />
            </g>
          </g>
          {/* the sensors are under the robot; drawn on top so they stay visible over the tape */}
          <rect x={lx - 6} y={sy - 6} width="12" height="12" rx="2" fill="#8b5cf6" stroke="#fff" strokeWidth="2" />
          <rect x={rx - 6} y={sy - 6} width="12" height="12" rx="2" fill="#06b6d4" stroke="#fff" strokeWidth="2" />
          <text x={lx - 10} y={sy + 4} className="sim__small" textAnchor="end">L</text>
          <text x={rx + 10} y={sy + 4} className="sim__small">R</text>
          <text x={x} y={130 + size * 0.5 + 22} className="sim__small" textAnchor="middle">drag the robot</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">Dashboard · Reflectance</div>
          <div className="sim__dashValue sim__dashValue--two">
            <span className="sim__dashKey" style={{color: '#8b5cf6'}}>Left</span>
            <span className="sim__dashNum">{left.toFixed(4)}</span>
            <span className="sim__dashKey" style={{color: '#06b6d4'}}>Right</span>
            <span className="sim__dashNum">{right.toFixed(4)}</span>
          </div>
          <Sparkline series={[histL.current, histR.current]} min={0} max={1} threshold={0.5} colors={['#8b5cf6', '#06b6d4']} />
        </div>
        <div className="sim__controls">
          <label className="sim__slider">
            Slide the robot
            <input type="range" min={120} max={560} value={Math.round(x)} onChange={(e) => setX(Number(e.target.value))} />
          </label>
          <p className="sim__note">
            White bounces light back: a small number. Black tape soaks it up: a big number.
            The two sensors cross the tape one after the other.
          </p>
        </div>
      </div>
    </figure>
  );
}

/* ---------- Running the lesson's programs ---------- */

const ROOMS = [ // two rooms joined by a hallway, px, clockwise
  [20, 20], [250, 20], [250, 160], [430, 160], [430, 20], [660, 20],
  [660, 400], [430, 400], [430, 260], [250, 260], [250, 400], [20, 400],
];
const ROOM_SEGS = ROOMS.map((p, i) => [p, ROOMS[(i + 1) % ROOMS.length]]);

function insidePoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function rayHit(ox, oy, dx, dy, segs) {
  let best = Infinity;
  for (const [[x1, y1], [x2, y2]] of segs) {
    const ex = x2 - x1;
    const ey = y2 - y1;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const tt = ((x1 - ox) * ey - (y1 - oy) * ex) / den;
    const u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
    if (tt > 0 && u >= 0 && u <= 1 && tt < best) best = tt;
  }
  return best;
}

function pushOut(pos, r, segs) {
  for (const [[x1, y1], [x2, y2]] of segs) {
    const ex = x2 - x1;
    const ey = y2 - y1;
    const L = ex * ex + ey * ey;
    const u = clamp(((pos.x - x1) * ex + (pos.y - y1) * ey) / L, 0, 1);
    const cx = x1 + u * ex;
    const cy = y1 + u * ey;
    const d = Math.hypot(pos.x - cx, pos.y - cy);
    if (d < r && d > 1e-6) {
      pos.x = cx + ((pos.x - cx) / d) * r;
      pos.y = cy + ((pos.y - cy) / d) * r;
    }
  }
}

const SETUPS = {
  range: {
    scale: 2, // px per cm
    robotCm: 11.2,
    speedCm: 20,
    start: {x: 135, y: 210, h: 0},
    threshold: 28,
    cell: 20,
    inside: (x, y) => insidePoly(x, y, ROOMS),
    sensorAhead: 0.5, // fraction of body size ahead of centre
  },
  line: {
    scale: 6,
    robotCm: 11.2,
    speedCm: 12,
    start: {x: 340, y: 210, h: 0},
    threshold: 0.5,
    cell: 16,
    ring: {x: 340, y: 210, rCm: 22.9, tapeCm: 1.9}, // an 18 in circle
    inside: (x, y) => Math.hypot(x - 340, y - 210) < 22.9 * 6 - 6,
    // The robot is drawn as the XRP Nano and its position is the middle of
    // the axle, so it turns about the axle. The left sensor sits ahead of the
    // axle and to the left, as in LS (from the 1-1 bottom-plate photo).
    sensorAhead: LS.aheadOfAxle,
    sensorSide: LS.gapCm / 2, // cm left of the middle
  },
};

const MODES = {
  stop: {label: 'Stop'},
  bounce: {label: 'Turn around'},
  random: {label: 'Random turns'},
};

function newWorld(setup) {
  return {
    x: setup.start.x, y: setup.start.y, h: setup.start.h,
    phase: 'idle', mode: null, turnLeft: 0, lastTurn: null,
    trail: [[setup.start.x, setup.start.y]], cells: new Set(), hist: [], acc: 0, turns: 0,
  };
}

export function SensorRoamSim({sensor = 'range'}) {
  const S = SETUPS[sensor];
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const world = React.useRef(newWorld(S));
  const [, force] = React.useReducer((n) => n + 1, 0);
  const [fast, setFast] = React.useState(false);

  // Count floor cells so "covered" can be a percentage.
  const totalCells = React.useMemo(() => {
    let n = 0;
    for (let x = S.cell / 2; x < 680; x += S.cell) for (let y = S.cell / 2; y < 420; y += S.cell) if (S.inside(x, y)) n++;
    return n;
  }, [S]);

  const size = S.robotCm * S.scale;
  const sensorPoint = (w) => {
    const ahead = size * S.sensorAhead;
    const side = sensor === 'line' ? S.sensorSide * S.scale : 0;
    const c = Math.cos(w.h);
    const s = Math.sin(w.h);
    // heading h: 0 = right, positive = counter-clockwise on screen (y grows down).
    // The sensor sits `ahead` in front and `side` to the robot's left.
    return {x: w.x + ahead * c - side * s, y: w.y - ahead * s - side * c};
  };

  const read = (w) => {
    const p = sensorPoint(w);
    if (sensor === 'range') {
      const d = rayHit(p.x, p.y, Math.cos(w.h), -Math.sin(w.h), ROOM_SEGS);
      return {value: d / S.scale, hit: {x: p.x + d * Math.cos(w.h), y: p.y - d * Math.sin(w.h)}, p};
    }
    const {ring} = S;
    const dCm = (Math.hypot(p.x - ring.x, p.y - ring.y) - ring.rCm * S.scale) / S.scale;
    return {value: lineValue(dCm, ring.tapeCm / 2), p};
  };
  const triggered = (v) => (sensor === 'range' ? v < S.threshold : v > S.threshold);

  const start = (mode) => {
    const w = newWorld(S);
    w.mode = mode;
    w.phase = 'drive';
    world.current = w;
    force();
  };
  const reset = () => { world.current = newWorld(S); force(); };

  const running = world.current.phase === 'drive' || world.current.phase === 'turn';

  useFrame(visible && running, (dtRaw) => {
    const w = world.current;
    const steps = fast ? 4 : 1;
    for (let k = 0; k < steps; k++) {
      const dt = dtRaw;
      if (w.phase === 'drive') {
        const v = S.speedCm * S.scale * dt;
        w.x += v * Math.cos(w.h);
        w.y -= v * Math.sin(w.h);
        if (sensor === 'range') pushOut(w, size * 0.55, ROOM_SEGS);
        const last = w.trail[w.trail.length - 1];
        if (Math.hypot(w.x - last[0], w.y - last[1]) > 4) {
          w.trail.push([w.x, w.y]);
          if (w.trail.length > 6000) w.trail.shift();
        }
        w.cells.add(`${Math.floor(w.x / S.cell)},${Math.floor(w.y / S.cell)}`);
        const r = read(w);
        if (triggered(r.value)) {
          if (w.mode === 'stop') {
            w.phase = 'stopped';
          } else {
            const deg = w.mode === 'bounce' ? 180 : 135 + Math.floor(Math.random() * 91);
            w.turnLeft = rad(deg);
            w.lastTurn = deg;
            w.turns += 1;
            w.phase = 'turn';
          }
        }
      } else if (w.phase === 'turn') {
        const step = Math.min(w.turnLeft, rad(200) * dt);
        w.h += step; // positive turn = left, counter-clockwise
        w.turnLeft -= step;
        if (w.turnLeft <= 1e-6) w.phase = 'drive';
      }
    }
    w.acc += dtRaw;
    if (w.acc >= 0.05) {
      w.acc = 0;
      const v = read(w).value;
      w.hist.push(sensor === 'range' ? Math.min(v, 400) : v);
      if (w.hist.length > 200) w.hist.shift();
    }
    force();
  });

  const w = world.current;
  const r = read(w);
  const covered = Math.round((100 * [...w.cells].filter((c) => {
    const [i, j] = c.split(',').map(Number);
    return S.inside((i + 0.5) * S.cell, (j + 0.5) * S.cell);
  }).length) / totalCells);

  const isRange = sensor === 'range';
  const valueText = isRange ? `${r.value.toFixed(1)}` : r.value.toFixed(4);
  const untilText = isRange ? 'until Sonar distance < 28' : 'until Left reflectance > 0.5';
  const ifText = isRange ? 'Sonar distance < 28' : 'Left reflectance > 0.5';
  const lastStep = w.mode === 'random'
    ? `turn a random 135° to 225°${w.lastTurn ? ` (this time: ${w.lastTurn}°)` : ''}`
    : 'turn 180°';
  const step = w.phase === 'drive' ? 1 : w.phase === 'turn' || w.phase === 'stopped' ? 2 : -1;
  const deg = (-w.h * 180) / Math.PI;

  return (
    <figure className="sim sim--roam" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 420" className="sim__svg" role="img"
             aria-label={isRange
               ? 'Two rooms joined by a hallway, seen from above, with the robot in the left room. Run a program and the robot drives, measures the wall ahead with its rangefinder, and stops, turns around or turns a random amount. A faint trail shows where it has been.'
               : 'An 18 inch circle of black tape seen from above, with the robot in the middle. Run a program and the robot drives until its line sensor sees the tape, then stops, turns around or turns a random amount. A faint trail shows where it has been.'}>
          <rect x="0" y="0" width="680" height="420" className="sim__bg" />
          {isRange ? (
            <polygon points={ROOMS.map((p) => p.join(',')).join(' ')} className="sim__room" />
          ) : (
            <g>
              <rect x="40" y="10" width="600" height="400" rx="10" fill="#fbfbf8" stroke="#d6d8db" />
              <circle cx={S.ring.x} cy={S.ring.y} r={S.ring.rCm * S.scale} fill="none" stroke="#151515" strokeWidth={S.ring.tapeCm * S.scale} />
              <text x="60" y="400" className="sim__small">18 in circle of black tape</text>
            </g>
          )}
          <polyline points={w.trail.map((p) => p.join(',')).join(' ')} className="sim__trail" />
          {isRange && w.phase !== 'idle' && r.hit && (
            <g>
              <line x1={r.p.x} y1={r.p.y} x2={r.hit.x} y2={r.hit.y} className="sim__beam" />
              <circle cx={r.hit.x} cy={r.hit.y} r="4" className="sim__hit" />
            </g>
          )}
          {isRange && w.phase === 'stopped' && (
            <g transform={`translate(${r.p.x} ${r.p.y}) rotate(${deg})`}>
              <rect x="1" y={-8.5 * 2.54 * S.scale / 2} width={11 * 2.54 * S.scale - 2} height={8.5 * 2.54 * S.scale} className="sim__paper" />
              <text x={(11 * 2.54 * S.scale) / 2} y="4" className="sim__tiny" textAnchor="middle">11 in</text>
            </g>
          )}
          <g transform={`translate(${w.x} ${w.y}) rotate(${deg})`}>
            {isRange ? (
              <NanoTop size={size} eyes />
            ) : (
              <g>
                <XrpNanoTop size={size} />
                {/* the left line sensor, under the robot, drawn on top so it shows */}
                <rect x={size * S.sensorAhead - 5} y={-S.sensorSide * S.scale - 5} width="10" height="10" rx="2"
                      fill="#8b5cf6" stroke="#fff" strokeWidth="2" />
              </g>
            )}
          </g>
          {w.phase === 'idle' && (
            <text x="340" y={isRange ? 300 : 120} className="sim__label" textAnchor="middle">Pick a program below to run it</text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">Dashboard · {isRange ? 'Rangefinder' : 'Reflectance'}</div>
          <div className="sim__dashValue">
            <span className="sim__dashKey" style={isRange ? undefined : {color: '#8b5cf6'}}>{isRange ? 'Distance' : 'Left'}</span>
            <span className={'sim__dashNum' + (triggered(r.value) ? ' is-hot' : '')}>{valueText}</span>
            {isRange && <span className="sim__dashUnit">cm</span>}
          </div>
          <Sparkline series={[w.hist]} min={0} max={isRange ? 300 : 1} threshold={S.threshold}
                     colors={[isRange ? '#10b981' : '#8b5cf6']} />
          <div className="sim__stat">Floor covered: <strong>{covered}%</strong>{w.turns ? ` · turns: ${w.turns}` : ''}</div>
        </div>
        <div className="sim__controls">
          {w.mode === 'stop' || w.mode === null ? (
            <ol className="sim__steps">
              <li className={step === 1 ? 'is-on' : ''}>Drive forward</li>
              <li className={step === 1 ? 'is-on' : ''}>Repeat {untilText}</li>
              <li className={step === 2 ? 'is-on' : ''}>Stop motors</li>
            </ol>
          ) : (
            <ul className="sim__steps sim__steps--loop">
              <li>Repeat forever:</li>
              <li className={step === 2 ? 'is-on' : ''}>if {ifText} → {lastStep}</li>
              <li className={step === 1 ? 'is-on' : ''}>else → drive forward</li>
            </ul>
          )}
          <div className="sim__buttons">
            {Object.entries(MODES).map(([m, {label}]) => (
              <button key={m} type="button" className={'sim__btn' + (w.mode === m ? ' is-active' : '')} onClick={() => start(m)}>
                ▶ {label}
              </button>
            ))}
          </div>
          <div className="sim__buttons">
            <button type="button" className="sim__btn sim__btn--quiet" onClick={() => setFast((f) => !f)}>
              {fast ? 'Normal speed' : 'Fast forward ×4'}
            </button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={reset}>Reset</button>
          </div>
        </div>
      </div>
    </figure>
  );
}
