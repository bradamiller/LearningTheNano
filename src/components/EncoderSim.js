import React from 'react';
import {XrpNanoTop, NANO_FRONT} from './XrpNano';

/**
 * <EncoderSim />: how an optical wheel encoder works, for Lesson 2-2.
 *
 * A wheel spins with a slotted disk on its axle. A light shines through the
 * slots onto a light sensor; each slot that passes sends one pulse down a wire
 * to the Nano's brain, which counts them. An inset shows the sensor from the
 * side (light, disk edge, light sensor). Pure React + SVG, no images.
 *
 * Simplified on purpose: the drawing has 12 slots on the wheel's own axle.
 * On the real robot the encoder is on the motor shaft, before the gearbox.
 * XRPLib (encoder.py) gives the Nano 12 counts per motor turn and a 68:1
 * gearbox, so 816 counts per wheel turn, and a 3.46 cm wheel
 * (differential_drive.py). Not measured on a production Nano.
 */

const SLOTS = 12;
const PITCH = (2 * Math.PI) / SLOTS;
const WHEEL_CM = 3.46 * Math.PI; // distance around the Nano's wheel, from XRPLib

const W = {cx: 140, cy: 150, tire: 92, rim: 70, diskR: 60, slotIn: 44, slotOut: 56};
const SENSOR = {x: W.cx + 50, y: W.cy}; // sensor sits at 3 o'clock on the disk
const WIRE = {x0: 214, x1: 540, y: 150, bump: 20, speed: 240}; // px per second (slowed way down)
const FLOOR_Y = W.cy + W.tire;
const INSET = {x: 262, y: 14, w: 210, h: 114};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const frac = (v) => v - Math.floor(v);
// Light gets through when a slot is in front of the sensor.
const isOpen = (theta) => frac(theta / PITCH) < 0.5;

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

// An annular wedge (a slot window) between two angles, in world coordinates.
function slotPath(a1, a2) {
  const p = (r, a) => `${W.cx + r * Math.cos(a)} ${W.cy + r * Math.sin(a)}`;
  return `M ${p(W.slotIn, a1)} L ${p(W.slotOut, a1)} A ${W.slotOut} ${W.slotOut} 0 0 1 ${p(W.slotOut, a2)} `
    + `L ${p(W.slotIn, a2)} A ${W.slotIn} ${W.slotIn} 0 0 0 ${p(W.slotIn, a1)} Z`;
}

export default function EncoderSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  // Start with the sensor in the middle of a solid part of the disk.
  const sim = React.useRef({
    theta: -PITCH * 0.25, simT: 0, open: false,
    edges: [], // {t, on}: times the sensor switched, oldest first
    arrived: 0, count: 0, flash: 0, target: null,
  });
  const [, setTick] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const [speed, setSpeed] = React.useState(0.25); // wheel turns per second

  const travel = (WIRE.x1 - WIRE.x0) / WIRE.speed; // seconds for a pulse to reach the brain
  const s = sim.current;

  useFrame(visible, (dt) => {
    const st = sim.current;
    const moving = running || st.target !== null;
    st.simT += dt;
    if (moving) {
      const v = st.target !== null ? Math.max(speed, 0.2) : speed;
      let next = st.theta + v * 2 * Math.PI * dt;
      if (st.target !== null && next >= st.target) {
        next = st.target;
        st.target = null;
      }
      st.theta = next;
      const open = isOpen(st.theta);
      if (open !== st.open) {
        st.open = open;
        st.edges.push({t: st.simT, on: open});
      }
    }
    // Count each pulse when its front edge reaches the brain.
    for (const e of st.edges) {
      if (e.on && e.t > st.arrived && e.t + travel <= st.simT) {
        st.count += 1;
        st.flash = 0.18;
        st.arrived = e.t;
      }
    }
    st.flash = Math.max(0, st.flash - dt);
    // Forget edges that have left the wire, keeping the last one for the wire's state.
    while (st.edges.length > 1 && st.edges[1].t + travel < st.simT) st.edges.shift();
    setTick((k) => (k + 1) % 1000000);
  });

  const turnOnce = () => {
    setRunning(false);
    s.target = s.theta + 2 * Math.PI;
  };
  const reset = () => {
    setRunning(false);
    s.target = null;
    s.count = 0;
    s.arrived = s.simT;
    s.edges = s.edges.length ? [{t: s.simT, on: s.open}] : [];
  };

  // Wire: the signal at x left the sensor (x - x0) / speed seconds ago.
  const stateAt = (tau) => {
    let on = false;
    for (const e of s.edges) { if (e.t <= tau) on = e.on; else break; }
    return on;
  };
  const xOf = (t) => WIRE.x0 + (s.simT - t) * WIRE.speed;
  const pts = [];
  let on = stateAt(s.simT - travel);
  const hi = WIRE.y - WIRE.bump;
  pts.push([WIRE.x1, on ? hi : WIRE.y]);
  const inWire = s.edges.filter((e) => e.t > s.simT - travel && e.t <= s.simT);
  for (let i = 0; i < inWire.length; i++) {
    const e = inWire[i];
    const x = xOf(e.t);
    pts.push([x, on ? hi : WIRE.y]);
    on = e.on;
    pts.push([x, on ? hi : WIRE.y]);
  }
  pts.push([WIRE.x0, s.open ? hi : WIRE.y]);
  const wave = pts.map(([x, y]) => `${x},${y}`).join(' ');

  // Slots on the disk: slot n spans disk angles -(n+0.5)·pitch .. -n·pitch.
  const slots = Array.from({length: SLOTS}, (_, n) =>
    slotPath(-(n + 0.5) * PITCH + s.theta, -n * PITCH + s.theta));

  // Inset: the disk edge moving through the sensor, seen from the side.
  const ix = INSET.x + INSET.w / 2; // disk edge x
  const iy = INSET.y + 60; // beam height
  const period = 40; // px per slot in the inset
  const phase = s.theta / PITCH;
  const teeth = [];
  for (let n = Math.floor(phase) - 3; n <= Math.floor(phase) + 3; n++) {
    const y1 = iy + (n + 0.5 - phase) * period;
    const y2 = iy + (n + 1 - phase) * period;
    teeth.push([y1, y2]);
  }

  const turns = s.count / SLOTS;
  const floorShift = (s.theta * W.tire) % 40;
  const spokeAngles = [0, 1, 2, 3, 4].map((k) => s.theta + (k * 2 * Math.PI) / 5);

  return (
    <figure className="sim encoderSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 290" className="sim__svg" role="img"
             aria-label="A robot wheel with a slotted disk on its axle. A light sensor sits at the edge of the disk. As the wheel turns, light shines through each slot, and the sensor sends a pulse down a wire to the robot's brain, which counts the pulses. An inset shows the sensor from the side: a light, the edge of the disk, and the light sensor.">
          <rect x="0" y="0" width="680" height="290" className="sim__bg" />

          {/* floor, moving as the wheel rolls */}
          <rect x="0" y={FLOOR_Y} width="680" height={290 - FLOOR_Y} className="sim__floor" />
          {Array.from({length: 19}, (_, i) => i * 40 - floorShift).map((x, i) => (
            <line key={i} x1={x} x2={x} y1={FLOOR_Y + 6} y2={FLOOR_Y + 16} className="sim__tick" />
          ))}

          {/* wheel: tire, rim, spokes, a red mark so you can see it turn */}
          <circle cx={W.cx} cy={W.cy} r={W.tire} fill="#2b2f33" />
          <circle cx={W.cx} cy={W.cy} r={W.rim} fill="#5b6168" />
          {spokeAngles.map((a, i) => (
            <line key={i} x1={W.cx} y1={W.cy} x2={W.cx + (W.rim - 4) * Math.cos(a)} y2={W.cy + (W.rim - 4) * Math.sin(a)}
                  stroke="#3c4247" strokeWidth="8" strokeLinecap="round" />
          ))}
          <circle cx={W.cx + (W.tire - 10) * Math.cos(s.theta - Math.PI / 2)}
                  cy={W.cy + (W.tire - 10) * Math.sin(s.theta - Math.PI / 2)} r="6" fill="#d1182c" />

          {/* the slotted encoder disk */}
          <circle cx={W.cx} cy={W.cy} r={W.diskR} fill="#cfd4d8" stroke="#8a9096" strokeWidth="2" opacity="0.97" />
          {slots.map((d, i) => <path key={i} d={d} fill="#1d2630" />)}
          <circle cx={W.cx} cy={W.cy} r="12" fill="#8a9096" stroke="#5b6168" strokeWidth="2" />
          <text x={W.cx} y={W.cy + 34} className="sim__tiny" textAnchor="middle">slotted disk</text>

          {/* the sensor at the edge of the disk */}
          {s.open && <circle cx={SENSOR.x} cy={SENSOR.y} r="13" fill="#fde047" opacity="0.85" />}
          <rect x={SENSOR.x - 13} y={SENSOR.y - 15} width="26" height="30" rx="4"
                fill="rgba(60,66,71,0.35)" stroke="#3c4247" strokeWidth="3" />
          <text x="238" y="204" className="sim__small">light sensor</text>
          <line x1="242" x2={SENSOR.x + 8} y1="192" y2={SENSOR.y + 16} className="sim__tick" />

          {/* the wire and the pulses travelling along it */}
          <line x1={WIRE.x0} x2={WIRE.x1} y1={WIRE.y} y2={WIRE.y} stroke="#9aa3ab" strokeWidth="5" strokeLinecap="round" />
          <polyline points={wave} fill="none" stroke="#d1182c" strokeWidth="3" strokeLinejoin="round" />
          <text x={(WIRE.x0 + WIRE.x1) / 2} y={WIRE.y + 26} className="sim__small" textAnchor="middle">wire: pulses →</text>

          {/* the Nano's brain, counting */}
          <g>
            <rect x="540" y="92" width="126" height="116" rx="10" fill="#1f3b5c"
                  stroke={s.flash > 0 ? '#fde047' : '#142d50'} strokeWidth={s.flash > 0 ? 5 : 2} />
            <text x="603" y="114" textAnchor="middle" fill="#e8edf2" style={{font: '700 13px var(--ifm-font-family-base)'}}>Nano&apos;s brain</text>
            <text x="603" y="130" textAnchor="middle" fill="#9fb0c2" style={{font: '600 11px var(--ifm-font-family-base)'}}>counts pulses</text>
            <rect x="556" y="140" width="94" height="52" rx="6" fill="#111820" />
            <text x="603" y="178" textAnchor="middle" fill={s.flash > 0 ? '#fde047' : '#e8edf2'}
                  style={{font: '700 30px ui-monospace, SFMono-Regular, Menlo, monospace'}}>{s.count}</text>
          </g>

          {/* inset: the sensor from the side */}
          <g>
            <rect x={INSET.x} y={INSET.y} width={INSET.w} height={INSET.h} rx="8" fill="#ffffff" stroke="#9aa3ab" strokeWidth="1.5" />
            <text x={INSET.x + 8} y={INSET.y + 15} className="sim__tiny">Inside the sensor (side view)</text>
            <clipPath id="encoderSimInset">
              <rect x={INSET.x} y={INSET.y + 22} width={INSET.w} height={INSET.h - 42} />
            </clipPath>
            {/* the light */}
            <circle cx={INSET.x + 30} cy={iy} r="10" fill="#fde047" stroke="#b45309" strokeWidth="2" />
            <text x={INSET.x + 30} y={iy + 26} className="sim__tiny" textAnchor="middle">light</text>
            {/* beam: all the way when a slot is there, stopped by the disk otherwise */}
            <line x1={INSET.x + 42} y1={iy} x2={s.open ? INSET.x + INSET.w - 42 : ix - 5} y2={iy}
                  stroke="#facc15" strokeWidth="6" strokeLinecap="round" opacity="0.9" />
            {/* the disk edge, teeth moving past */}
            <g clipPath="url(#encoderSimInset)">
              {teeth.map(([y1, y2], i) => (
                <rect key={i} x={ix - 5} y={y1} width="10" height={y2 - y1} fill="#8a9096" stroke="#5b6168" />
              ))}
            </g>
            <text x={ix} y={INSET.y + INSET.h - 6} className="sim__tiny" textAnchor="middle">disk edge</text>
            {/* the light sensor */}
            <rect x={INSET.x + INSET.w - 42} y={iy - 12} width="18" height="24" rx="3"
                  fill={s.open ? '#10b981' : '#3c4247'} stroke="#1d2630" strokeWidth="2" />
            <text x={INSET.x + INSET.w - 33} y={iy + 26} className="sim__tiny" textAnchor="middle">sensor</text>
            <text x={INSET.x + INSET.w - 33} y={iy - 18} className="sim__tiny" textAnchor="middle"
                  style={{fill: s.open ? '#047857' : '#5b6168'}}>{s.open ? 'ON' : 'off'}</text>
          </g>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">The brain&apos;s count</div>
          <div className="sim__dashValue sim__dashValue--two">
            <span className="sim__dashKey">Pulses</span>
            <span className="sim__dashNum">{s.count}</span>
            <span className="sim__dashKey">Wheel turns</span>
            <span className="sim__dashNum">{turns.toFixed(2)}</span>
          </div>
          <div className="sim__stat">
            {SLOTS} slots, so {SLOTS} pulses = 1 wheel turn.<br />
            1 Nano wheel turn rolls about {WHEEL_CM.toFixed(0)} cm, so far: about {(turns * WHEEL_CM).toFixed(1)} cm.
          </div>
        </div>
        <div className="sim__controls">
          <div className="sim__buttons">
            <button type="button" className={`sim__btn${running ? ' is-active' : ''}`}
                    onClick={() => { s.target = null; setRunning((r) => !r); }}>
              {running ? 'Stop the wheel' : 'Spin the wheel'}
            </button>
            <button type="button" className="sim__btn" onClick={turnOnce} disabled={s.target !== null}>Turn once</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={reset}>Reset count</button>
          </div>
          <label className="sim__slider">
            Wheel speed
            <input type="range" min="0.05" max="0.6" step="0.05" value={speed}
                   onChange={(e) => setSpeed(Number(e.target.value))} />
          </label>
          <p className="sim__note">
            Slot in front of the light: the sensor sees light and turns <b>on</b>. Solid disk: light blocked,
            <b> off</b>. Each slot sends one pulse. Faster wheel, pulses closer together.
            (Slowed way down: a real encoder sends hundreds of pulses a second.)
          </p>
        </div>
      </div>
    </figure>
  );
}

/**
 * <WheelRollSim />: one wheel turn rolls the robot one circumference.
 * The tire's edge is painted; as the wheel rolls, the paint is laid on the
 * floor, so the floor line is the tire "unrolled". Turn 1 red, turn 2 blue.
 */
const ROLL = {x0: 70, floor: 150, R: 44, speed: 2.2}; // speed in radians per second
const TURN_COLORS = ['#d1182c', '#2563eb'];

function arcPath(cx, cy, r, a1, a2) {
  const p = (a) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  const large = a2 - a1 > Math.PI ? 1 : 0;
  return `M ${p(a1)} A ${r} ${r} 0 ${large} 1 ${p(a2)}`;
}

export function WheelRollSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [phi, setPhi] = React.useState(0); // radians rolled so far
  const [target, setTarget] = React.useState(0);
  const TWO_PI = 2 * Math.PI;

  useFrame(visible && phi < target, (dt) => {
    setPhi((p) => Math.min(target, p + ROLL.speed * dt));
  });

  const {x0, floor, R} = ROLL;
  const C = TWO_PI * R; // circumference in px
  const cx = x0 + phi * R;
  const cy = floor - R;
  const turns = phi / TWO_PI;
  const k = Math.min(1, Math.floor(turns + 1e-9)); // which turn is being rolled
  const local = phi - k * TWO_PI; // radians into this turn
  const done = turns >= 2 - 1e-9;
  const spokes = [0, 1, 2, 3, 4].map((i) => phi + (i * TWO_PI) / 5);

  return (
    <figure className="sim wheelRoll" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 215" className="sim__svg" role="img"
             aria-label="A wheel with a painted tire rolls along the floor. As it rolls, the paint is laid on the floor in a straight line. After one full turn, the line is exactly as long as the distance around the tire: one circumference.">
          <rect x="0" y="0" width="680" height="215" className="sim__bg" />
          <rect x="0" y={floor} width="680" height={215 - floor} className="sim__floor" />

          {/* paint laid on the floor, one color per turn */}
          {[0, 1].map((t) => {
            const len = clamp(phi - t * TWO_PI, 0, TWO_PI) * R;
            return len > 0 ? (
              <rect key={t} x={x0 + t * C} y={floor - 3} width={len} height="6" rx="2" fill={TURN_COLORS[t]} />
            ) : null;
          })}

          {/* start mark and a measuring bracket under each finished turn */}
          <line x1={x0} x2={x0} y1={floor - 8} y2={floor + 30} stroke="#3c4247" strokeWidth="2" />
          <text x={x0} y={floor + 44} className="sim__small" textAnchor="middle">start</text>
          {[0, 1].map((t) => (phi >= (t + 1) * TWO_PI - 1e-6 ? (
            <g key={t}>
              <line x1={x0 + (t + 1) * C} x2={x0 + (t + 1) * C} y1={floor - 8} y2={floor + 30} stroke="#3c4247" strokeWidth="2" />
              <line x1={x0 + t * C + 3} x2={x0 + (t + 1) * C - 3} y1={floor + 22} y2={floor + 22} stroke={TURN_COLORS[t]} strokeWidth="2" />
              <text x={x0 + t * C + C / 2} y={floor + 44} className="sim__small" textAnchor="middle">
                {t === 0 ? '1st turn = 1 circumference' : '2nd turn = 1 more'}
              </text>
            </g>
          ) : null))}

          {/* the wheel */}
          <circle cx={cx} cy={cy} r={R} fill="#2b2f33" />
          <circle cx={cx} cy={cy} r={R * 0.68} fill="#5b6168" />
          {spokes.map((a, i) => (
            <line key={i} x1={cx} y1={cy} x2={cx + R * 0.62 * Math.cos(a)} y2={cy + R * 0.62 * Math.sin(a)}
                  stroke="#3c4247" strokeWidth="5" strokeLinecap="round" />
          ))}
          <circle cx={cx} cy={cy} r={R * 0.16} fill="#8a9096" />
          {/* paint still on the tire for the turn being rolled */}
          {!done && (local < 1e-3
            ? <circle cx={cx} cy={cy} r={R - 3} fill="none" stroke={TURN_COLORS[k]} strokeWidth="5" />
            : <path d={arcPath(cx, cy, R - 3, Math.PI / 2 + local, Math.PI / 2 + TWO_PI)}
                    fill="none" stroke={TURN_COLORS[k]} strokeWidth="5" />)}
          {/* the mark that started on the floor */}
          <circle cx={cx + (R - 3) * Math.cos(Math.PI / 2 + phi)} cy={cy + (R - 3) * Math.sin(Math.PI / 2 + phi)}
                  r="5" fill="#fde047" stroke="#3c4247" strokeWidth="1.5" />
          {phi === 0 && (
            <text x={x0 + R + 16} y={cy - R + 10} className="sim__small">paint around the tire</text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">Distance traveled</div>
          <div className="sim__dashValue sim__dashValue--two">
            <span className="sim__dashKey">Turns</span>
            <span className="sim__dashNum">{turns.toFixed(2)}</span>
            <span className="sim__dashKey">Distance</span>
            <span className="sim__dashNum" style={{fontSize: '1rem'}}>{turns.toFixed(2)} × circumference</span>
          </div>
          <div className="sim__stat">On a Nano, about {(turns * WHEEL_CM).toFixed(1)} cm.</div>
        </div>
        <div className="sim__controls">
          <div className="sim__buttons">
            <button type="button" className="sim__btn" disabled={phi < target || phi >= TWO_PI}
                    onClick={() => setTarget(TWO_PI)}>Roll 1 turn</button>
            <button type="button" className="sim__btn" disabled={phi < target || done}
                    onClick={() => setTarget(Math.min(2 * TWO_PI, Math.ceil(turns + 1e-9) * TWO_PI + (phi === 0 ? TWO_PI : 0)))}>
              {phi === 0 ? 'Roll 2 turns' : 'Roll 1 more'}
            </button>
            <button type="button" className="sim__btn sim__btn--quiet"
                    onClick={() => { setPhi(0); setTarget(0); }}>Start over</button>
          </div>
          <p className="sim__note">
            Watch the paint: the wheel lays its whole tire flat on the floor in one turn.
            So one turn moves the robot exactly one <b>circumference</b>.
          </p>
        </div>
      </div>
    </figure>
  );
}

/* ---------- <StraightSim />: the Straight block counts pulses to a distance ---------- */

// Same simplified encoder as above: 12 pulses per wheel turn, about 11 cm a turn.
const CM_PER_PULSE = WHEEL_CM / SLOTS;
const ST = {x0: 110, pxcm: 12, maxCm: 40, robotY: 108, size: 64, ruler: 160, vmax: 30}; // vmax: cm/s at effort 1 (slowed)
const EFFORT_COLORS = {0.3: '#2563eb', 0.5: '#16a34a', 0.8: '#d1182c'};
const BLOCK_BROWN = '#925f52'; // the drive blocks' color in XRPCode

function BlockChip({children}) {
  return (
    <span style={{display: 'inline-block', background: BLOCK_BROWN, color: '#fff', fontWeight: 700,
                  borderRadius: 6, padding: '0.2rem 0.55rem', fontSize: '0.9rem', whiteSpace: 'nowrap'}}>
      {children}
    </span>
  );
}

function NumChip({children}) {
  return (
    <span style={{display: 'inline-block', background: '#fff', color: '#1d2630', borderRadius: 999,
                  padding: '0 0.45rem', margin: '0 0.15rem', fontWeight: 700}}>{children}</span>
  );
}

export function StraightSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [cm, setCm] = React.useState(30);
  const [effort, setEffort] = React.useState(0.5);
  const run = React.useRef({d: 0, t: 0, going: false, goal: 0}).current;
  const [stops, setStops] = React.useState([]); // efforts of finished runs to the current distance
  const [going, setGoing] = React.useState(false);
  const [, redraw] = React.useState(0);

  const goalPulses = Math.round(cm / CM_PER_PULSE);
  const goalCm = goalPulses * CM_PER_PULSE;

  useFrame(visible && going, (dt) => {
    if (!run.going) return;
    const left = run.goal - run.d;
    const v = effort * ST.vmax * clamp(left / 5, 0.3, 1); // eases off near the end, like the real block
    run.d = Math.min(run.goal, run.d + v * dt);
    run.t += dt;
    if (run.d >= run.goal - 1e-9) {
      run.going = false;
      setGoing(false);
      setStops((list) => [...list, effort]);
    }
    redraw((x) => x + 1);
  });

  const pulses = Math.min(goalPulses, Math.floor(run.d / CM_PER_PULSE + 1e-6));
  const reset = () => { Object.assign(run, {d: 0, t: 0, going: false, goal: 0}); setGoing(false); redraw((x) => x + 1); };
  const go = () => { Object.assign(run, {d: 0, t: 0, going: true, goal: goalCm}); setGoing(true); };
  const pick = (fn) => { reset(); fn(); };

  const axleX = ST.x0 - NANO_FRONT * ST.size + run.d * ST.pxcm;
  const flagX = ST.x0 + cm * ST.pxcm;
  const cellW = (cm * ST.pxcm) / goalPulses;
  const arrived = !going && run.goal > 0;

  return (
    <figure className="sim straightSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 200" className="sim__svg" role="img"
             aria-label="A Nano drives along a ruler toward a flag. A row of boxes above it lights up one box for each encoder pulse. When every box is lit, the robot has driven the distance and stops at the flag.">
          <rect x="0" y="0" width="680" height="200" className="sim__bg" />
          <rect x="0" y="62" width="680" height="138" className="sim__floor" />

          {/* the pulse counter: one box per pulse the robot must count */}
          <text x={ST.x0 - 10} y="34" className="sim__small" textAnchor="end">pulses</text>
          {Array.from({length: goalPulses}, (_, i) => (
            <rect key={i} x={ST.x0 + i * cellW + 1} y="20" width={Math.max(2, cellW - 2)} height="20" rx="3"
                  fill={i < pulses ? '#fbbf24' : '#ffffff'} stroke="#9aa3ab" strokeWidth="1" />
          ))}
          <text x={flagX + 8} y="35" className="sim__small">{pulses} of {goalPulses}</text>

          {/* ruler */}
          <rect x={ST.x0 - 20} y={ST.ruler} width={ST.maxCm * ST.pxcm + 40} height="30" rx="3" fill="#fdf6d8" stroke="#b8a76a" />
          {Array.from({length: ST.maxCm + 1}, (_, i) => (
            <line key={i} x1={ST.x0 + i * ST.pxcm} x2={ST.x0 + i * ST.pxcm} y1={ST.ruler}
                  y2={ST.ruler + (i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5)} className="sim__tick" />
          ))}
          {[0, 10, 20, 30, 40].map((i) => (
            <text key={i} x={ST.x0 + i * ST.pxcm} y={ST.ruler + 26} className="sim__tiny" textAnchor="middle">{i} cm</text>
          ))}

          {/* start line and goal flag */}
          <line x1={ST.x0} x2={ST.x0} y1="66" y2={ST.ruler} stroke="#3c4247" strokeWidth="2" strokeDasharray="5 4" />
          <line x1={flagX} x2={flagX} y1="50" y2={ST.ruler} stroke="#d1182c" strokeWidth="2.5" />
          <path d={`M ${flagX} 50 L ${flagX + 22} 57 L ${flagX} 64 Z`} fill="#d1182c" />

          {/* where earlier runs stopped */}
          {stops.slice(-8).map((e, i) => (
            <circle key={i} cx={flagX + 12 + i * 11} cy={ST.ruler - 9} r="4.5" fill={EFFORT_COLORS[e]} stroke="#fff" strokeWidth="1" />
          ))}

          <g transform={`translate(${axleX} ${ST.robotY})`}>
            <XrpNanoTop size={ST.size} />
          </g>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">The block</div>
          <div style={{margin: '0.35rem 0 0.5rem'}}>
            <BlockChip>Straight cm:<NumChip>{cm}</NumChip>Effort:<NumChip>{effort}</NumChip></BlockChip>
          </div>
          <div className="sim__dashValue sim__dashValue--two">
            <span className="sim__dashKey">Pulses</span>
            <span className={`sim__dashNum${going ? ' is-hot' : ''}`}>{pulses} / {goalPulses}</span>
            <span className="sim__dashKey">Time</span>
            <span className="sim__dashNum">{run.t.toFixed(1)} s</span>
          </div>
          <div className="sim__stat">
            {arrived ? `Stopped at the flag, ${cm} cm.` : `${cm} cm is about ${goalPulses} pulses.`}
          </div>
        </div>
        <div className="sim__controls">
          <div className="sim__buttons" aria-label="Distance">
            {[10, 20, 30].map((d) => (
              <button key={d} type="button" className={`sim__btn${cm === d ? ' is-active' : ''}`} disabled={going}
                      onClick={() => pick(() => { setCm(d); setStops([]); })}>{d} cm</button>
            ))}
          </div>
          <div className="sim__buttons" aria-label="Effort">
            {[0.3, 0.5, 0.8].map((e) => (
              <button key={e} type="button" className={`sim__btn${effort === e ? ' is-active' : ''}`} disabled={going}
                      onClick={() => pick(() => setEffort(e))}>Effort {e}</button>
            ))}
          </div>
          <div className="sim__buttons">
            <button type="button" className="sim__btn" disabled={going} onClick={go}>Run</button>
            <button type="button" className="sim__btn sim__btn--quiet" disabled={going}
                    onClick={() => { reset(); setStops([]); }}>Start over</button>
          </div>
          <p className="sim__note">
            Run it at each effort. Each run leaves a dot at the spot where it stopped. Watch the time too.
          </p>
        </div>
      </div>
    </figure>
  );
}

/* ---------- <SpeedSim />: holding a speed by counting pulses each second ---------- */

const SP = {robotX: 210, base: 186, period: 1100, hill: 60, pxcm: 5, vmax: 40, grav: 140, target: 20};
const R_WHEEL = 13;

function hillHeight(x) {
  const {period: P, hill: H} = SP;
  const u = ((x % P) + P) % P;
  if (u < 250) return 0;
  if (u < 510) return (H * (u - 250)) / 260;
  if (u < 620) return H;
  if (u < 880) return H * (1 - (u - 620) / 260);
  return 0;
}

function SpeedChart({series, max = 40, target, width = 220, height = 70}) {
  const n = 600;
  const toY = (v) => height - 4 - (clamp(v, 0, max) / max) * (height - 8);
  const pts = series.slice(-n).map((v, i, arr) => `${(width * (i + n - arr.length)) / (n - 1)},${toY(v)}`);
  return (
    <svg className="sim__spark" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <rect x="0" y="0" width={width} height={height} rx="6" className="sim__sparkBg" />
      <line x1="0" x2={width} y1={toY(target)} y2={toY(target)} className="sim__sparkThreshold" />
      {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke="#38bdf8" strokeWidth="2" />}
    </svg>
  );
}

export function SpeedSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [mode, setMode] = React.useState('effort');
  const [going, setGoing] = React.useState(true);
  const sim = React.useRef({s: 0, v: 0, integ: 0, effort: 0.5, hist: []});
  const [, redraw] = React.useState(0);

  useFrame(visible && going, (dt) => {
    const m = sim.current;
    const steps = Math.max(1, Math.ceil(dt / 0.01));
    for (let k = 0; k < steps; k += 1) {
      const h = dt / steps;
      const dhdx = (hillHeight(m.s + 1) - hillHeight(m.s - 1)) / 2;
      const sin = dhdx / Math.hypot(1, dhdx);
      if (mode === 'speed') {
        const err = SP.target - m.v;
        m.integ = clamp(m.integ + err * h, -10, 10);
        m.effort = clamp(0.5 + 0.03 * err + 0.12 * m.integ, 0, 1);
      } else {
        m.effort = 0.5;
      }
      m.v += (4 * (m.effort * SP.vmax - m.v) - SP.grav * sin) * h;
      m.s += m.v * SP.pxcm * h;
    }
    m.hist.push(m.v);
    if (m.hist.length > 700) m.hist.splice(0, m.hist.length - 700);
    redraw((x) => x + 1);
  });

  const m = sim.current;
  const switchMode = (next) => {
    setMode(next);
    m.integ = 0;
    m.hist = [];
    setGoing(true);
  };

  // ground, drawn from the robot's place on the hill
  const groundY = (sx) => SP.base - hillHeight(m.s + (sx - SP.robotX));
  const pts = [];
  for (let sx = 0; sx <= 680; sx += 8) pts.push(`${sx},${groundY(sx)}`);
  const ticks = [];
  for (let wx = Math.ceil((m.s - SP.robotX) / 40) * 40; wx < m.s + 680 - SP.robotX; wx += 40) {
    const sx = wx - m.s + SP.robotX;
    ticks.push(<line key={wx} x1={sx} x2={sx} y1={groundY(sx) + 4} y2={groundY(sx) + 12} className="sim__tick" />);
  }
  const dhdx = (hillHeight(m.s + 1) - hillHeight(m.s - 1)) / 2;
  const tilt = (-Math.atan(dhdx) * 180) / Math.PI;
  const spin = m.s / R_WHEEL;
  const pps = Math.max(0, m.v / CM_PER_PULSE);
  const where = dhdx > 0.05 ? 'uphill' : dhdx < -0.05 ? 'downhill' : 'flat';

  return (
    <figure className="sim speedSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 220" className="sim__svg" role="img"
             aria-label="A Nano drives over hills. With Set effort, it slows down going up and speeds up going down. With Set speed, it counts encoder pulses each second and gives the motors more effort going up and less going down, so its speed stays steady.">
          <rect x="0" y="0" width="680" height="220" className="sim__bg" />
          <polygon points={`0,220 ${pts.join(' ')} 680,220`} className="sim__floor" />
          <polyline points={pts.join(' ')} fill="none" stroke="#a8977c" strokeWidth="2" />
          {ticks}

          {/* the Nano from the side */}
          <g transform={`translate(${SP.robotX} ${groundY(SP.robotX)}) rotate(${tilt})`}>
            <rect x="-34" y="-36" width="64" height="20" rx="6" fill="#38b6d4" stroke="#1d86a3" strokeWidth="2" />
            <rect x="-20" y="-44" width="34" height="9" rx="3" fill="#f5f5f5" stroke="#9aa3ab" />
            <circle cx="24" cy="-5" r="5" fill="#5b6168" />
            <g transform={`translate(-14 ${-R_WHEEL})`}>
              <circle r={R_WHEEL} fill="#2b2f33" />
              <circle r={R_WHEEL * 0.55} fill="#5b6168" />
              <line x1="0" y1="0" x2={R_WHEEL * 0.9 * Math.cos(spin)} y2={R_WHEEL * 0.9 * Math.sin(spin)}
                    stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
            </g>
          </g>

          {/* effort meter */}
          <text x="20" y="26" className="sim__small">motor effort</text>
          <rect x="20" y="34" width="160" height="16" rx="4" fill="#ffffff" stroke="#9aa3ab" />
          <rect x="20" y="34" width={160 * m.effort} height="16" rx="4" fill="#d1182c" />
          <text x="188" y="47" className="sim__small">{m.effort.toFixed(2)}</text>
          {mode === 'speed' && Math.abs(m.effort - 0.5) > 0.05 && (
            <text x="236" y="47" className="sim__small" style={{fill: m.effort > 0.5 ? '#b91c1c' : '#1d4ed8'}}>
              {m.effort > 0.5 ? 'more effort, to keep the pulses up' : 'less effort, to hold the pulses down'}
            </text>
          )}

          <text x={SP.robotX} y={groundY(SP.robotX) - 60} className="sim__small" textAnchor="middle">{where}</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">What the encoders say</div>
          <div className="sim__dashValue sim__dashValue--two">
            <span className="sim__dashKey">Pulses a second</span>
            <span className="sim__dashNum">{Math.round(pps)}</span>
            <span className="sim__dashKey">Speed</span>
            <span className="sim__dashNum">{Math.round(m.v)} cm/s</span>
          </div>
          <SpeedChart series={m.hist} target={SP.target} />
          <div className="sim__stat">Dashed line: 20 cm/s</div>
        </div>
        <div className="sim__controls">
          <div className="sim__buttons">
            <button type="button" className={`sim__btn${mode === 'effort' ? ' is-active' : ''}`}
                    onClick={() => switchMode('effort')}>Set effort 0.5</button>
            <button type="button" className={`sim__btn${mode === 'speed' ? ' is-active' : ''}`}
                    onClick={() => switchMode('speed')}>Set speed 20 cm/s</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={() => setGoing((g) => !g)}>
              {going ? 'Pause' : 'Go'}
            </button>
          </div>
          <p className="sim__note">
            {mode === 'effort'
              ? 'Same effort the whole way: watch the speed drop on the way up and jump on the way down.'
              : 'The brain counts pulses each second. Too few: more effort. Too many: less effort. The speed stays near the line.'}
          </p>
        </div>
      </div>
    </figure>
  );
}
