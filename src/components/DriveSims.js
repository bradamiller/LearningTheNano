import React from 'react';
import {XrpNanoTop, NANO_FRONT} from './XrpNano';
import {useVisible, useFrame} from './SensorSims';
import {LS} from './lineFollowCore';
import {newDrive, drive, moveName, MOVES, arcade, clamp, WALL, newWallRun, wallStep} from './driveCore';

/**
 * Driving animations. The model is in driveCore.js.
 *
 *   <DriveSim />           Lesson 2-1: a slider for each wheel's effort. The Nano
 *                          drives as the sliders move, and a list of moves to find
 *                          fills in as students make each one.
 *   <DriveSim arcade />    the same with Arcade's Straight and Turn, showing how the
 *                          two numbers become the two wheel efforts.
 *   <StopAtWallSim />      Lesson 3-1: the same stop program at different efforts.
 *                          Each run leaves a mark, so students can compare where the
 *                          robot saw the wall and where it ended up.
 */

const FWD = '#10b981'; // forward, as on the effort scale
const BACK = '#d1182c';
const AMBER = '#d97706';
const K = 4.6; // px per cm
const SIZE = LS.robotCm * K;
const W = 680;
const H = 280;

const sign = (v) => (Math.abs(v) < 0.005 ? '0' : (v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace(/0$/, ''));

// The wheel's push: an arrow along the robot's x, from the axle.
function WheelArrow({y, effort}) {
  const col = effort > 0 ? FWD : BACK;
  const dir = Math.sign(effort);
  const len = 14 + Math.abs(effort) * 62;
  if (Math.abs(effort) < 0.005) return <circle cx="0" cy={y} r="5" fill="#6b7480" />;
  return (
    <g>
      <line x1="0" x2={dir * (len - 9)} y1={y} y2={y} stroke={col} strokeWidth="7" strokeLinecap="round" />
      <path d={`M ${dir * len} ${y} L ${dir * (len - 14)} ${y - 9} L ${dir * (len - 14)} ${y + 9} Z`} fill={col} />
    </g>
  );
}

// A bar from -1 to 1, filled from the middle.
function EffortBar({value}) {
  const px = Math.abs(value) * 60;
  return (
    <svg viewBox="0 0 120 14" className="lfSim__bar" aria-hidden="true">
      <rect x="0" y="2" width="120" height="10" rx="5" fill="#111820" />
      <rect x={value >= 0 ? 60 : 60 - px} y="2" width={px} height="10" rx="3" fill={value >= 0 ? FWD : '#f87171'} />
      <line x1="60" x2="60" y1="0" y2="14" stroke="#e8edf2" strokeWidth="1.5" />
    </svg>
  );
}

function Slider({label, ends, value, onChange}) {
  return (
    <label className="sim__slider">
      <span>{label}: <strong>{sign(value)}</strong></span>
      <input type="range" min="-10" max="10" step="1" value={Math.round(value * 10)}
             onChange={(e) => onChange(Number(e.target.value) / 10)} />
      <span className="driveSim__ends"><span>{ends[0]}</span><span>0</span><span>{ends[1]}</span></span>
    </label>
  );
}

const GOALS = [
  {label: 'Straight', is: (m) => m === 'forward'},
  {label: 'Backward', is: (m) => m === 'backward'},
  {label: 'Curve left', is: (m) => m === 'curve-left'},
  {label: 'Curve right', is: (m) => m === 'curve-right'},
  {label: 'Swing around one wheel', is: (m) => m === 'pivot'},
  {label: 'Spin in place', is: (m) => m === 'spin-left' || m === 'spin-right'},
];

export function DriveSim({arcade: isArcade = false}) {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [a, setA] = React.useState(0); // left effort, or Straight
  const [b, setB] = React.useState(0); // right effort, or Turn
  const [, force] = React.useReducer((n) => n + 1, 0);
  const world = React.useRef(null);
  const fresh = () => ({r: newDrive(), cx: 0, cy: 0, trail: [[0, 0]]});
  if (!world.current) world.current = fresh();
  const found = React.useRef(GOALS.map(() => 0));

  const [left, right] = isArcade ? arcade(a, b) : [a, b];
  const move = moveName(left, right);
  const w = world.current;
  const moving = move !== 'stopped' || Math.abs(w.r.vl) + Math.abs(w.r.vr) > 0.2;

  useFrame(visible && moving, (dt) => {
    const n = Math.max(1, Math.ceil(dt * 250));
    for (let k = 0; k < n; k++) drive(w.r, dt / n, left, right);
    // the floor scrolls when the robot gets near an edge
    const mx = (W / 2 - 110) / K;
    const my = (H / 2 - 85) / K;
    w.cx = clamp(w.cx, w.r.x - mx, w.r.x + mx);
    w.cy = clamp(w.cy, w.r.y - my, w.r.y + my);
    const last = w.trail[w.trail.length - 1];
    if (Math.hypot(w.r.x - last[0], w.r.y - last[1]) > 0.7) {
      w.trail.push([w.r.x, w.r.y]);
      if (w.trail.length > 500) w.trail.shift();
    }
    GOALS.forEach((g, i) => { if (g.is(move)) found.current[i] += dt; });
    force();
  });

  const reset = () => { world.current = fresh(); setA(0); setB(0); force(); };
  const X = (x) => W / 2 + (x - w.cx) * K;
  const Y = (y) => H / 2 + (y - w.cy) * K;
  const deg = (-w.r.h * 180) / Math.PI;
  const grid = 10 * K; // a line every 10 cm
  const gx = ((X(0) % grid) + grid) % grid;
  const gy = ((Y(0) % grid) + grid) % grid;
  const scaled = isArcade && Math.abs(a) + Math.abs(b) > 1.001;

  return (
    <figure className="sim driveSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox={`0 0 ${W} ${H}`} className="sim__svg" role="img"
             aria-label={isArcade
               ? 'The Nano seen from above on a grid floor. Two sliders set Arcade\'s Straight and Turn. An arrow at each wheel shows the effort that Arcade works out for it. With Turn at zero both arrows match and the robot drives straight. A plus Turn makes the right wheel stronger and the robot curves left; a minus Turn curves it right.'
               : 'The Nano seen from above on a grid floor. Two sliders set the effort of the left wheel and the right wheel, from minus 1 to 1. An arrow at each wheel shows which way it pushes and how hard, and the robot drives to match, leaving a trail.'}>
          <rect x="0" y="0" width={W} height={H} fill="#fbfbf8" />
          <g className="shapeSim__grid">
            {Array.from({length: Math.ceil(W / grid) + 1}, (_, i) => <line key={`x${i}`} x1={gx + (i - 1) * grid} x2={gx + (i - 1) * grid} y1="0" y2={H} />)}
            {Array.from({length: Math.ceil(H / grid) + 1}, (_, i) => <line key={`y${i}`} y1={gy + (i - 1) * grid} y2={gy + (i - 1) * grid} x1="0" x2={W} />)}
          </g>
          {w.trail.length > 1 && (
            <polyline points={w.trail.concat([[w.r.x, w.r.y]]).map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')} className="sim__trail" />
          )}
          <g transform={`translate(${X(w.r.x).toFixed(2)} ${Y(w.r.y).toFixed(2)}) rotate(${deg.toFixed(2)})`}>
            <XrpNanoTop size={SIZE} />
            <WheelArrow y={-SIZE * 0.72} effort={left} />
            <WheelArrow y={SIZE * 0.72} effort={right} />
          </g>
          <rect x="10" y="10" width="318" height="32" rx="8" fill="#ffffff" opacity="0.92" />
          <text x="22" y="32" className="sim__label">{move === 'stopped' ? 'Stopped. Move a slider to drive.' : MOVES[move]}</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">{isArcade ? 'What Arcade tells each wheel' : 'Effort at each wheel'}</div>
          <div className="lfSim__rows">
            <span className="sim__dashKey">Left</span>
            <EffortBar value={left} />
            <span className="lfSim__num">{sign(left)}</span>
            <span className="sim__dashKey">Right</span>
            <EffortBar value={right} />
            <span className="lfSim__num">{sign(right)}</span>
          </div>
          {isArcade ? (
            <div className="lfSim__eq driveSim__eq">
              <div>Left = Straight − Turn</div>
              <div>Right = Straight + Turn</div>
              {scaled && <div className="driveSim__small">A wheel can't go past 1, so both are shrunk to fit.</div>}
            </div>
          ) : (
            <div className="lfSim__key driveSim__key">
              <span style={{color: '#34d399'}}>➜ forward</span>
              <span style={{color: '#f87171'}}>➜ backward</span>
            </div>
          )}
        </div>
        <div className="sim__controls">
          <Slider label={isArcade ? 'Straight' : 'Left wheel'} ends={['−1 back', 'forward 1']} value={a} onChange={setA} />
          <Slider label={isArcade ? 'Turn' : 'Right wheel'} ends={isArcade ? ['−1 right', 'left 1'] : ['−1 back', 'forward 1']} value={b} onChange={setB} />
          <div className="sim__buttons">
            <button type="button" className="sim__btn" onClick={() => { setA(0); setB(0); }}>■ Stop</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={reset}>Start over</button>
          </div>
        </div>
        {!isArcade && (
          <div className="driveSim__goals" aria-live="polite">
            <strong>Can you find all six?</strong>
            {GOALS.map((g, i) => {
              const ok = found.current[i] > 0.8;
              return <span key={g.label} className={'driveSim__goal' + (ok ? ' is-found' : '')}>{ok ? '✓' : '○'} {g.label}</span>;
            })}
          </div>
        )}
      </div>
    </figure>
  );
}

/* ---------- Lesson 3-1: why a faster robot stops closer ---------- */

const SK = 5.6; // px per cm
const WALL_X = 640;
const RY = 122;
const xOf = (d) => WALL_X - d * SK;
const NOSE = NANO_FRONT * LS.robotCm;

export function StopAtWallSim({efforts = [0.2, 0.5, 1], limit = 28}) {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [effort, setEffort] = React.useState(null);
  const [runs, setRuns] = React.useState([]);
  const [, force] = React.useReducer((n) => n + 1, 0);
  const world = React.useRef(null);
  const w = world.current;

  const start = (e) => {
    world.current = newWallRun(e, limit);
    setEffort(e);
    setRuns((r) => r.filter((x) => x.effort !== e));
  };
  const clear = () => { world.current = null; setEffort(null); setRuns([]); };

  useFrame(visible && w && !w.done, (dt) => {
    const m = world.current;
    const n = Math.max(1, Math.ceil(dt * 500));
    for (let k = 0; k < n && !m.done; k++) wallStep(m, dt / n);
    if (m.done) setRuns((r) => [...r.filter((x) => x.effort !== m.effort), {effort: m.effort, saw: m.sawAt, stop: m.d}].sort((p, q) => p.effort - q.effort));
    force();
  });

  const d = w ? w.d : WALL.start;
  const rolling = w && w.sawAt !== null;
  const done = w && w.done;
  const rows = efforts.map((e) => ({effort: e, run: runs.find((r) => r.effort === e)}));

  return (
    <figure className="sim driveSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 300" className="sim__svg" role="img"
             aria-label={`The Nano seen from above, driving at a wall. A dashed line marks ${limit} centimeters from the wall, where the program says to stop. The robot always reaches the line first and stops after it, because it takes a moment to see the wall and a moment to roll to a stop. The faster it drives, the farther past the line it stops. Below, each run leaves a bar showing how far past the line it went.`}>
          <rect x="0" y="0" width="680" height="300" className="sim__bg" />
          <rect x="12" y="44" width={WALL_X - 12} height="136" rx="10" fill="#fbfbf8" stroke="#d6d8db" />
          <rect x={WALL_X} y="30" width="22" height="258" fill="#8a6f55" />
          <rect x={WALL_X} y="30" width="5" height="258" fill="#6d5642" />
          <text x={WALL_X + 11} y="22" textAnchor="middle" className="sim__small">wall</text>
          <line x1={xOf(limit)} x2={xOf(limit)} y1="44" y2="288" stroke="#fbbf24" strokeWidth="3" strokeDasharray="8 6" />
          <text x={xOf(limit)} y="34" textAnchor="middle" className="stopSim__tag" fill={AMBER}>{limit} cm: stop here</text>
          {w && !done && !rolling && (
            <line x1={xOf(d)} x2={WALL_X} y1={RY} y2={RY} className="sim__beam" />
          )}
          <g transform={`translate(${xOf(d) - NOSE * SK} ${RY})`}>
            <XrpNanoTop size={LS.robotCm * SK} />
          </g>
          <text x="26" y="70" className="sim__label" fill={rolling ? AMBER : undefined}>
            {!w ? 'Pick an effort to run it' : done ? `Stopped ${d.toFixed(0)} cm from the wall` : rolling ? 'Motors off, still rolling' : 'Driving, checking the distance'}
          </text>
          {/* one bar per effort: how far past the line it went */}
          {rows.map(({effort: e, run}, i) => {
            const y = 204 + i * 30;
            return (
              <g key={e}>
                <text x={xOf(limit) - 12} y={y + 5} textAnchor="end" className="sim__small" opacity={run ? 1 : 0.45}>effort {e}</text>
                {run && (
                  <g>
                    <rect x={xOf(limit)} y={y - 8} width={Math.max(2, (limit - run.stop) * SK)} height="16" rx="3" fill={AMBER} />
                    <text x={xOf(limit) + (limit - run.stop) * SK + 8} y={y + 5} className="sim__small">{(limit - run.stop).toFixed(0)} cm past</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__controls">
          <div className="sim__buttons">
            {efforts.map((e) => (
              <button key={e} type="button" className={'sim__btn' + (effort === e ? ' is-active' : '')} onClick={() => start(e)}>▶ Effort {e}</button>
            ))}
            <button type="button" className="sim__btn sim__btn--quiet" onClick={clear}>Clear</button>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default DriveSim;
