import React from 'react';
import {XrpNanoTop} from './XrpNano';
import {useVisible, useFrame} from './SensorSims';
import {LS} from './lineFollowCore';
import {facing, sideMiss, newRun, runStep, routeLength, FLOOR, START, BOX, ZONE} from './turnCore';

/**
 * Lesson 2-3 animations. The geometry is in turnCore.js.
 *
 *   <TurnToSim />      one Turn block and a ring of degrees. Plus sweeps blue to the
 *                      left, minus sweeps orange to the right. Four things to find,
 *                      one of them the same direction by turning the other way.
 *   <TurnMissSim />    a turn that is a few degrees off, then a drive: how far to the
 *                      side the robot ends up.
 *   <RouteSim />       three legs and two turns around a box into a zone. Students
 *                      measure on a 10 cm grid, set the five numbers and run it.
 *   <MazeMap />        the maze to tape on the floor, with its sizes.
 *   <MazeMap route />  the same with a route drawn on it, for teachers.
 */

const LEFT = '#2563eb'; // plus, to the left
const RIGHT = '#d97706'; // minus, to the right
const signed = (n) => (n < 0 ? `−${-n}` : n > 0 ? `+${n}` : '0');
const RAD = Math.PI / 180;

/* ---------- Turn to a direction ---------- */

const TW = 480;
const TH = 360;
const CX = TW / 2;
const CY = 182;
const R = 118;
const TURN_RATE = 160; // degrees a second on screen
const STAR = 60;
const BALL = -135;

// A spot on a ring around the robot. 0 = straight ahead, up the screen.
const at = (deg, r) => [CX - r * Math.sin(deg * RAD), CY - r * Math.cos(deg * RAD)];
const arc = (sweep, r) => {
  const pts = [];
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / 4));
  for (let i = 0; i <= n; i += 1) {
    // Past a full turn it would cover itself, so it winds in a little as it goes.
    const a = (sweep * i) / n;
    pts.push(at(a, r - (10 * Math.abs(a)) / 360).map((v) => v.toFixed(1)).join(','));
  }
  return pts.join(' ');
};

function Star({x, y}) {
  const pts = Array.from({length: 10}, (_, i) => {
    const r = i % 2 ? 7 : 16;
    return `${(x + r * Math.sin(i * 36 * RAD)).toFixed(1)},${(y - r * Math.cos(i * 36 * RAD)).toFixed(1)}`;
  }).join(' ');
  return <polygon points={pts} fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" strokeLinejoin="round" />;
}

const FINDS = [
  {label: 'Face the star', is: (t) => facing(t, STAR)},
  {label: 'Face the ball', is: (t) => facing(t, BALL)},
  {label: 'All the way around', is: (t) => Math.abs(t) === 360},
  {label: 'Face the star by turning right', is: (t) => t < 0 && facing(t, STAR)},
];

export function TurnToSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [deg, setDeg] = React.useState(90);
  const [found, setFound] = React.useState(FINDS.map(() => false));
  const [, force] = React.useReducer((n) => n + 1, 0);
  const run = React.useRef({want: 0, now: 0, on: false, ran: false});
  const r = run.current;

  const change = (v) => {
    setDeg(v);
    run.current = {want: 0, now: 0, on: false, ran: false};
  };
  const go = () => {
    run.current = {want: deg, now: 0, on: true, ran: true};
    force();
  };
  useFrame(visible && r.on, (dt) => {
    const m = run.current;
    const step = TURN_RATE * dt;
    const todo = m.want - m.now;
    if (Math.abs(todo) <= step) {
      m.now = m.want;
      m.on = false;
      setFound((f) => f.map((v, i) => v || (m.want !== 0 && FINDS[i].is(m.want))));
    } else m.now += Math.sign(todo) * step;
    force();
  });

  const col = r.now < 0 ? RIGHT : LEFT;
  const done = r.ran && !r.on;
  const sees = !done ? null : facing(r.want, STAR) ? 'the star' : facing(r.want, BALL) ? 'the ball' : null;
  const [sx, sy] = at(STAR, R + 34);
  const [bx, by] = at(BALL, R + 34);
  const say = !r.ran ? 'Pick a number, then run it'
    : r.on ? (r.want < 0 ? 'Turning right' : 'Turning left')
      : r.want === 0 ? 'A turn of 0 goes nowhere'
        : sees ? `Facing ${sees}`
          : Math.abs(r.want) === 360 ? 'Facing the way it started' : `Turned ${Math.abs(r.want)}° ${r.want < 0 ? 'right' : 'left'}`;

  return (
    <figure className="sim driveSim turnSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox={`0 0 ${TW} ${TH}`} className="sim__svg" role="img"
             aria-label="The Nano seen from above in the middle of a ring marked in degrees. It starts facing up the page. Plus numbers run around to the left and minus numbers to the right, and they meet at 180, right behind it. A star sits ahead and to the left, a ball behind and to the right. The robot turns by the number on the slider, leaving a blue arc for left and an orange arc for right.">
          <rect x="0" y="0" width={TW} height={TH} className="shapeSim__floor" />
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="#c5ccd3" strokeWidth="2" />
          {Array.from({length: 24}, (_, i) => i * 15 - 165).map((a) => {
            const big = a % 45 === 0;
            const [x1, y1] = at(a, R - (big ? 9 : 5));
            const [x2, y2] = at(a, R + (big ? 5 : 0));
            return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={big ? '#3c4247' : '#8b949d'} strokeWidth={big ? 2.5 : 1.5} />;
          })}
          <Star x={sx} y={sy} />
          <circle cx={bx} cy={by} r="14" fill="#f97316" stroke="#9a3412" strokeWidth="1.5" />
          <text x="16" y="30" className="turnSim__side" fill={LEFT}>⟲ left is +</text>
          <text x={TW - 16} y="30" textAnchor="end" className="turnSim__side" fill={RIGHT}>right is − ⟳</text>
          {Math.abs(r.now) > 1 && <polyline points={arc(r.now, R + 14)} fill="none" stroke={col} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />}
          {(() => {
            const [x, y] = at(r.now, R - 2);
            return <line x1={CX} y1={CY} x2={x} y2={y} stroke={r.ran ? col : '#8b949d'} strokeWidth="2.5" strokeDasharray="6 5" />;
          })()}
          {[0, 45, 90, 135, 180, -45, -90, -135].map((a) => {
            const [x, y] = at(a, R - 25);
            return (
              <text key={a} x={x} y={y + 5} textAnchor="middle" className="turnSim__num"
                    fill={a === 0 || a === 180 ? '#3c4247' : a > 0 ? LEFT : RIGHT}>{a === 180 ? '180' : signed(a)}</text>
            );
          })}
          <g transform={`translate(${CX} ${CY}) rotate(${(-90 - r.now).toFixed(2)})`}><XrpNanoTop size={82} /></g>
          <text x={CX} y={TH - 14} textAnchor="middle" className="sim__label" aria-live="polite">{say}</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__controls">
          <label className="sim__slider">
            <span>Turn Deg: <strong style={{color: deg < 0 ? RIGHT : deg > 0 ? LEFT : undefined}}>{signed(deg)}</strong></span>
            <input type="range" min="-24" max="24" step="1" value={-deg / 15} aria-valuetext={`${deg} degrees`}
                   onChange={(e) => change(-15 * Number(e.target.value) || 0)} />
            <span className="driveSim__ends"><span>left +360</span><span>0</span><span>−360 right</span></span>
          </label>
          <div className="sim__buttons">
            <button type="button" className="sim__btn" onClick={go}>▶ Turn</button>
          </div>
        </div>
        <div className="driveSim__goals" aria-live="polite">
          <strong>Can you find all four?</strong>
          {FINDS.map((f, i) => (
            <span key={f.label} className={'driveSim__goal' + (found[i] ? ' is-found' : '')}>{found[i] ? '✓' : '○'} {f.label}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}

/* ---------- A small miss grows with distance ---------- */

const MK = 2.55; // px per cm
const MX = 62;
const MY = 62;

export function TurnMissSim() {
  const [off, setOff] = React.useState(5);
  const [dist, setDist] = React.useState(40);
  const miss = sideMiss(off, dist);
  const ex = MX + dist * Math.cos(off * RAD) * MK;
  const ey = MY + miss * MK;
  const wide = miss >= 4;
  return (
    <figure className="sim driveSim">
      <div className="sim__stage">
        <svg viewBox="0 0 480 190" className="sim__svg" role="img"
             aria-label={`Seen from above. The planned path is a dashed line. The robot's turn was ${off} degrees off, so it drives along a slanted line instead. After ${dist} centimeters it is ${miss.toFixed(0)} centimeters to the side of the plan.`}>
          <rect x="0" y="0" width="480" height="190" className="shapeSim__floor" />
          <line x1={MX} y1={MY} x2="462" y2={MY} stroke="#7a8591" strokeWidth="2.5" strokeDasharray="7 6" />
          <text x="462" y={MY - 10} textAnchor="end" className="sim__small">the plan</text>
          <line x1={MX} y1={MY} x2={ex} y2={ey} stroke="#d1182c" strokeWidth="3.5" strokeLinecap="round" />
          <g opacity="0.35" transform={`translate(${MX} ${MY}) rotate(${off})`}><XrpNanoTop size={LS.robotCm * MK} /></g>
          <g transform={`translate(${ex} ${ey}) rotate(${off})`}><XrpNanoTop size={LS.robotCm * MK} /></g>
          {miss > 0.5 && <line x1={ex} x2={ex} y1={MY} y2={ey} stroke="#1f5f99" strokeWidth="3" />}
          {wide && <circle cx={ex} cy={MY} r="4" fill="#1f5f99" />}
          <text x="20" y="150" className="turnSim__miss">{miss.toFixed(0)} cm</text>
          <text x="20" y="172" className="sim__small">off to the side</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__controls">
          <label className="sim__slider"><span>The turn is off by: <strong>{off}°</strong></span>
            <input type="range" min="0" max="10" step="1" value={off} onChange={(e) => setOff(Number(e.target.value))} />
          </label>
        </div>
        <div className="sim__controls">
          <label className="sim__slider"><span>Then it drives: <strong>{dist} cm</strong></span>
            <input type="range" min="20" max="140" step="10" value={dist} onChange={(e) => setDist(Number(e.target.value))} />
          </label>
        </div>
      </div>
    </figure>
  );
}

/* ---------- Plan a route around a box ---------- */

const RK = 5; // px per cm
const ML = 26; // room for the grid's numbers
const MB = 24;
const px = (x) => ML + x * RK;
const py = (y) => 8 + y * RK;
const SHORT = 95; // cm: the second thing to find
const STEPS = [
  {label: 'Leg 1', unit: 'cm', min: 0, max: 80, step: 2},
  {label: 'Turn 1', unit: '°', min: -180, max: 180, step: 5},
  {label: 'Leg 2', unit: 'cm', min: 0, max: 80, step: 2},
  {label: 'Turn 2', unit: '°', min: -180, max: 180, step: 5},
  {label: 'Leg 3', unit: 'cm', min: 0, max: 80, step: 2},
];
const FIRST = [10, 0, 10, 0, 10];
const RESULTS = {
  box: 'Bumped the box',
  off: 'Off the edge of the floor',
  missed: 'Stopped, but not all inside the zone',
  zone: 'The whole robot is in the zone',
};

export function RouteSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [steps, setSteps] = React.useState(FIRST);
  const [last, setLast] = React.useState(null); // the trail of the run before
  const [found, setFound] = React.useState([false, false]);
  const [, force] = React.useReducer((n) => n + 1, 0);
  const run = React.useRef(null);
  const m = run.current;
  const running = m && !m.result;
  const total = routeLength(steps);

  const set = (i, v) => setSteps((s) => s.map((x, k) => (k === i ? v : x)));
  const go = () => {
    if (run.current) setLast(run.current.trail.concat([[run.current.pose.x, run.current.pose.y]]));
    run.current = newRun(steps);
    force();
  };
  const reset = () => { run.current = null; setLast(null); setSteps(FIRST); setFound([false, false]); };

  useFrame(visible && running, (dt) => {
    const c = run.current;
    runStep(c, dt);
    if (c.result === 'zone') setFound((f) => [true, f[1] || routeLength(c.steps) < SHORT]);
    force();
  });

  const pose = m ? m.pose : START;
  const path = (t) => t.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(' ');
  return (
    <figure className="sim driveSim routeSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox={`0 0 ${ML + FLOOR.w * RK + 10} ${8 + FLOOR.h * RK + MB}`} className="sim__svg" role="img"
             aria-label="A practice floor seen from above, with grid lines every 10 centimeters, 100 across and 64 down. The robot starts near the bottom left, facing right. A box blocks the way from the bottom edge up to 40 centimeters. The zone is at the top right, 24 centimeters on a side. The robot drives leg 1, turn 1, leg 2, turn 2 and leg 3 and leaves a trail.">
          <rect x={px(0)} y={py(0)} width={FLOOR.w * RK} height={FLOOR.h * RK} className="shapeSim__floor" stroke="#c5ccd3" />
          <g className="shapeSim__grid">
            {Array.from({length: 11}, (_, i) => <line key={`x${i}`} x1={px(i * 10)} x2={px(i * 10)} y1={py(0)} y2={py(FLOOR.h)} />)}
            {Array.from({length: 7}, (_, i) => <line key={`y${i}`} y1={py(FLOOR.h - i * 10)} y2={py(FLOOR.h - i * 10)} x1={px(0)} x2={px(FLOOR.w)} />)}
          </g>
          {Array.from({length: 6}, (_, i) => i * 20).map((c) => <text key={`a${c}`} x={px(c) + (c === 100 ? 8 : 0)} y={py(FLOOR.h) + 17} textAnchor={c === 100 ? 'end' : 'middle'} className="routeSim__tick">{c === 100 ? '100 cm' : c}</text>)}
          {[20, 40, 60].map((c) => <text key={`b${c}`} x={px(0) - 5} y={py(FLOOR.h - c) + 4} textAnchor="end" className="routeSim__tick">{c}</text>)}
          <rect x={px(ZONE.x)} y={py(ZONE.y)} width={ZONE.w * RK} height={ZONE.h * RK} className={'routeSim__zone' + (m && m.result === 'zone' ? ' is-in' : '')} />
          <text x={px(ZONE.x + ZONE.w / 2)} y={py(ZONE.y + ZONE.h) + 18} textAnchor="middle" className="sim__small">zone</text>
          <rect x={px(BOX.x)} y={py(BOX.y)} width={BOX.w * RK} height={BOX.h * RK} fill={m && m.result === 'box' ? '#e29a72' : '#d2b48c'} stroke="#8a6f55" strokeWidth="3" />
          <text x={px(BOX.x + BOX.w / 2)} y={py(BOX.y + BOX.h / 2) + 5} textAnchor="middle" className="sim__label">box</text>
          <circle cx={px(START.x)} cy={py(START.y)} r="5" fill="none" stroke="#1f5f99" strokeWidth="2.5" />
          {last && <polyline points={path(last)} className="shapeSim__path shapeSim__path--old" />}
          {m && <polyline points={path(m.trail.concat([[pose.x, pose.y]]))} className="routeSim__trail" />}
          <g transform={`translate(${px(pose.x).toFixed(2)} ${py(pose.y).toFixed(2)}) rotate(${(-pose.h).toFixed(2)})`}>
            <XrpNanoTop size={LS.robotCm * RK} />
            <circle r="5" fill="#d1182c" stroke="#fff" strokeWidth="2" />
          </g>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="routeSim__steps">
          {STEPS.map((s, i) => {
            const turn = i % 2 === 1;
            const v = steps[i];
            return (
              <label key={s.label} className={'routeSim__step' + (running && m.k === i ? ' is-on' : '')}>
                <span>{s.label}</span>
                <input type="range" min={s.min} max={s.max} step={s.step} value={turn ? -v : v}
                       aria-valuetext={`${v} ${turn ? 'degrees' : 'cm'}`}
                       onChange={(e) => set(i, (turn ? -1 : 1) * Number(e.target.value) || 0)} />
                <strong style={turn && v ? {color: v < 0 ? RIGHT : LEFT} : undefined}>{turn ? signed(v) : v}{s.unit === '°' ? '°' : ' cm'}</strong>
              </label>
            );
          })}
        </div>
        <div className="sim__controls routeSim__go">
          <div className="sim__buttons">
            <button type="button" className="sim__btn" onClick={go}>▶ Run</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={reset}>Start over</button>
          </div>
          <div className={'shapeSim__verdict' + (m && m.result === 'zone' ? ' is-ok' : '')} aria-live="polite">
            {!m ? 'Measure on the grid, set your numbers, then run' : running ? `Running ${STEPS[Math.min(m.k, 4)].label.toLowerCase()}` : RESULTS[m.result]}
          </div>
          <div className="routeSim__total">Driving in all: <strong>{total} cm</strong></div>
        </div>
        <div className="driveSim__goals" aria-live="polite">
          <strong>Find a route that:</strong>
          {['Parks in the zone', `Drives less than ${SHORT} cm`].map((g, i) => (
            <span key={g} className={'driveSim__goal' + (found[i] ? ' is-found' : '')}>{found[i] ? '✓' : '○'} {g}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}

/* ---------- The maze ---------- */

const IN = 26; // px per inch
const mx = (x) => 78 + x * IN;
const my = (y) => 44 + (15 - y) * IN;

function Dim({x1, y1, x2, y2, text}) {
  const up = x1 === x2;
  const [a, b, c, d] = [mx(x1), my(y1), mx(x2), my(y2)];
  const tick = (x, y) => (up ? <line x1={x - 5} x2={x + 5} y1={y} y2={y} /> : <line x1={x} x2={x} y1={y - 5} y2={y + 5} />);
  return (
    <g className="mazeMap__dim">
      <line x1={a} y1={b} x2={c} y2={d} />{tick(a, b)}{tick(c, d)}
      <text x={(a + c) / 2} y={(b + d) / 2 + 5} textAnchor="middle">{text}</text>
    </g>
  );
}

export function MazeMap({route = false}) {
  const wall = (pts) => <polyline points={pts.map(([x, y]) => `${mx(x)},${my(y)}`).join(' ')} />;
  return (
    <figure className="mazeMap">
      <svg viewBox="0 0 480 480" role="img"
           aria-label={'A maze map, 13 inches wide and 15 inches tall. Zone 1 is the bottom right corner, 5 by 4.5 inches. Zone 2 is near the top middle, 4.5 inches square, open on its left side. A wall runs up from the bottom beside zone 1 for 6.5 inches, then left for 4.5 inches, then down 2 inches. The lane across the middle is 4 inches wide and the lane up the left side is 3.5 inches wide.'
             + (route ? ' A dashed route runs up from zone 1, left along the middle lane, up the left lane, and right into zone 2.' : '')}>
        <rect x="0" y="0" width="480" height="480" fill="#fff" />
        <rect x={mx(8)} y={my(4.5)} width={5 * IN} height={4.5 * IN} fill="#dcebfd" />
        <rect x={mx(3.5)} y={my(15)} width={4.5 * IN} height={4.5 * IN} fill="#fde3dc" />
        <g className="mazeMap__walls">
          {wall([[0, 0], [13, 0], [13, 15], [0, 15], [0, 0]])}
          {wall([[8, 0], [8, 6.5], [3.5, 6.5], [3.5, 4.5]])}
          {wall([[8, 15], [8, 10.5], [3.5, 10.5]])}
        </g>
        <line x1={mx(8)} x2={mx(13)} y1={my(4.5)} y2={my(4.5)} stroke="#1f63c4" strokeWidth="2" strokeDasharray="7 5" />
        {route && (
          <g>
            <polyline points={[[10.5, 2.25], [10.5, 8.5], [1.75, 8.5], [1.75, 12.75], [5.2, 12.75]].map(([x, y]) => `${mx(x)},${my(y)}`).join(' ')} className="mazeMap__route" />
            <path d={`M ${mx(5.75)} ${my(12.75)} l -14 -8 l 0 16 Z`} fill="#0b8f63" />
          </g>
        )}
        <text x={mx(10.5)} y={my(1.4)} textAnchor="middle" className="mazeMap__zone">Zone 1</text>
        <text x={mx(5.75)} y={my(route ? 11.4 : 12.5)} textAnchor="middle" className="mazeMap__zone">Zone 2</text>
        <Dim x1={0} y1={-0.8} x2={8} y2={-0.8} text="8 in" />
        <Dim x1={8} y1={-0.8} x2={13} y2={-0.8} text="5 in" />
        <Dim x1={0} y1={15.7} x2={13} y2={15.7} text="13 in" />
        <Dim x1={-1.6} y1={0} x2={-1.6} y2={15} text="15 in" />
        <Dim x1={14} y1={0} x2={14} y2={4.5} text="4.5 in" />
        <Dim x1={0} y1={5} x2={3.5} y2={5} text="3.5 in" />
        <Dim x1={6.8} y1={6.5} x2={6.8} y2={10.5} text="4 in" />
        <Dim x1={4.4} y1={4.5} x2={4.4} y2={6.5} text="2 in" />
        <Dim x1={9} y1={10.5} x2={9} y2={15} text="4.5 in" />
      </svg>
    </figure>
  );
}

export default TurnToSim;
