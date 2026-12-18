import React from 'react';
import {XrpNanoTop, NANO_FRONT} from './XrpNano';
import {useVisible, useFrame, Sparkline} from './SensorSims';
import {
  LS, EDGE, lineValue, clamp, TRACK, TRACK_LENGTH, newRobot, step, sensorPoints,
} from './lineFollowCore';

/**
 * Line-following animations for Lessons 4-2 and 4-3.
 *
 *   <LineErrorSim sensors={1} />   slide the robot across a line: the reading, the
 *                                  setpoint, the error and which way it would steer
 *   <LineErrorSim sensors={2} />   the same with left minus right
 *   <LineFollowSim sensors={1} />  the follower program on a taped loop, with a
 *                                  gain slider: too low drifts off, too high wiggles
 *   <LineFollowSim sensors={2} compare />  two sensors, with a switch to compare
 *                                  against one sensor at the same gain and speed
 *
 * The robot model (sensor spacing, readings, top speed, motor lag) is in
 * lineFollowCore.js. Its numbers are estimates until a Nano is measured.
 */

const PURPLE = '#8b5cf6'; // left sensor, as in Lesson 4-1
const CYAN = '#06b6d4'; // right sensor
const LEFT_COL = '#2563eb'; // steer left (positive turn)
const RIGHT_COL = '#f59e0b'; // steer right (negative turn)

const fmt = (v, d = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);

function steerWord(turn) {
  if (Math.abs(turn) < 0.02) return 'Drive straight';
  return turn > 0 ? 'Steer left' : 'Steer right';
}

// A curved arrow from (x, y) pointing up, bending left (turn > 0) or right.
function SteerArrow({x, y, turn, max}) {
  const f = clamp(Math.abs(turn) / max, 0, 1);
  const dir = turn > 0 ? -1 : 1; // screen: left is smaller x
  const col = Math.abs(turn) < 0.02 ? '#10b981' : turn > 0 ? LEFT_COL : RIGHT_COL;
  const len = 46;
  const ex = x + dir * f * 70;
  const ey = y - len + f * 18;
  const cx = x;
  const cy = y - len;
  // arrowhead along the end direction
  const ang = Math.atan2(ey - cy, ex - cx) || -Math.PI / 2;
  const hx = (a) => ex + 12 * Math.cos(ang + a);
  const hy = (a) => ey + 12 * Math.sin(ang + a);
  const tip = f < 0.03 ? {x2: x, y2: y - len - 4} : null;
  return (
    <g>
      {tip ? (
        <g stroke={col} strokeWidth="7" strokeLinecap="round" fill={col}>
          <line x1={x} y1={y} x2={x} y2={y - len + 6} />
          <path d={`M ${x - 11} ${y - len + 10} L ${x} ${y - len - 6} L ${x + 11} ${y - len + 10} Z`} strokeWidth="2" />
        </g>
      ) : (
        <g>
          <path d={`M ${x} ${y} Q ${cx} ${cy} ${ex} ${ey}`} fill="none" stroke={col} strokeWidth="7" strokeLinecap="round" />
          <path d={`M ${ex + 6 * Math.cos(ang)} ${ey + 6 * Math.sin(ang)} L ${hx(2.5)} ${hy(2.5)} L ${hx(-2.5)} ${hy(-2.5)} Z`} fill={col} />
        </g>
      )}
    </g>
  );
}

// A small bar from 0 to 1 with the setpoint marked, for a reading.
function ReadingBar({value, color, setpoint}) {
  return (
    <svg viewBox="0 0 120 14" className="lfSim__bar" aria-hidden="true">
      <rect x="0" y="2" width="120" height="10" rx="5" fill="#111820" />
      <rect x="0" y="2" width={120 * clamp(value, 0, 1)} height="10" rx="5" fill={color} />
      {setpoint !== undefined && <line x1={120 * setpoint} x2={120 * setpoint} y1="0" y2="14" stroke="#fbbf24" strokeWidth="2" />}
    </svg>
  );
}

/* ---------- Slide the robot across the line ---------- */

const ZOOM = 28; // px per cm

export function LineErrorSim({sensors = 1}) {
  const two = sensors === 2;
  const svg = React.useRef(null);
  const drag = React.useRef(null);
  const size = LS.robotCm * ZOOM;
  const tapeX = 340;
  const half = LS.tapeCm / 2;
  const gapPx = (LS.gapCm / 2) * ZOOM;
  // where the robot's middle sits for each preset
  const presets = two
    ? [
      {label: 'Line under left', x: tapeX + gapPx},
      {label: 'Line in the middle', x: tapeX},
      {label: 'Line under right', x: tapeX - gapPx},
    ]
    : [
      {label: 'On white', x: tapeX - half * ZOOM - 1.4 * ZOOM + gapPx},
      {label: 'On the edge', x: tapeX - half * ZOOM + gapPx},
      {label: 'On the line', x: tapeX + gapPx},
    ];
  const [x, setX] = React.useState(two ? tapeX + 1.0 * ZOOM : presets[1].x + 0.12 * ZOOM);

  const axleY = 290;
  const sy = axleY - size * LS.aheadOfAxle;
  const lx = x - gapPx;
  const rx = x + gapPx;
  const left = lineValue((lx - tapeX) / ZOOM, half);
  const right = lineValue((rx - tapeX) / ZOOM, half);
  const error = two ? left - right : left - EDGE;
  const maxErr = two ? LS.black - LS.white : (LS.black - LS.white) / 2;
  const word = steerWord(error);
  const col = Math.abs(error) < 0.02 ? '#10b981' : error > 0 ? LEFT_COL : RIGHT_COL;

  const toX = (clientX) => {
    const r = svg.current.getBoundingClientRect();
    return clamp(((clientX - r.left) / r.width) * 680, tapeX - 190, tapeX + 190);
  };

  return (
    <figure className="sim lfSim">
      <div className="sim__stage">
        <svg ref={svg} viewBox="0 0 680 320" className="sim__svg" role="img"
             aria-label={two
               ? 'A close-up from above of the robot\'s front over a strip of black tape, with its left and right line sensors marked. Slide the robot sideways. When the line is under the left sensor, left minus right is positive and an arrow bends left. With the line in the middle, both read the same, the difference is zero and the arrow points straight. With the line under the right sensor, the difference is negative and the arrow bends right.'
               : 'A close-up from above of the robot\'s front over a strip of black tape, with its left line sensor marked. Slide the robot sideways. On white the reading is small, the error is negative and an arrow bends right, toward the line. On the edge of the tape the reading is halfway, the error is zero and the arrow points straight. On the tape the reading is big, the error is positive and the arrow bends left, back off the line.'}
             onPointerMove={(e) => { if (drag.current !== null) setX(toX(e.clientX) - drag.current); }}
             onPointerUp={() => { drag.current = null; }}
             onPointerLeave={() => { drag.current = null; }}>
          <rect x="0" y="0" width="680" height="320" fill="#fbfbf8" />
          <rect x={tapeX - half * ZOOM} y="0" width={LS.tapeCm * ZOOM} height="320" fill="#151515" />
          {!two && (
            <g>
              <line x1={tapeX - half * ZOOM} x2={tapeX - half * ZOOM} y1="0" y2="320" stroke="#fbbf24" strokeWidth="3" strokeDasharray="8 6" />
              <text x={tapeX - half * ZOOM - 8} y="20" className="sim__small" textAnchor="end">the edge</text>
            </g>
          )}
          <g transform={`translate(${x} ${axleY}) rotate(-90)`} style={{cursor: 'grab'}}
             onPointerDown={(e) => { drag.current = toX(e.clientX) - x; e.currentTarget.ownerSVGElement.setPointerCapture?.(e.pointerId); }}>
            <g opacity="0.55"><XrpNanoTop size={size} /></g>
          </g>
          {/* sensors, drawn on top so they show over the tape */}
          <rect x={lx - 9} y={sy - 9} width="18" height="18" rx="3" fill={PURPLE} stroke="#fff" strokeWidth="3" />
          <rect x={rx - 9} y={sy - 9} width="18" height="18" rx="3" fill={CYAN} stroke="#fff" strokeWidth="3" opacity={two ? 1 : 0.35} />
          <g className="lfSim__tag">
            <rect x={lx - 62} y={sy - 13} width="46" height="26" rx="6" fill={PURPLE} />
            <text x={lx - 39} y={sy + 5} textAnchor="middle">{left.toFixed(2)}</text>
          </g>
          {two && (
            <g className="lfSim__tag">
              <rect x={rx + 16} y={sy - 13} width="46" height="26" rx="6" fill={CYAN} />
              <text x={rx + 39} y={sy + 5} textAnchor="middle">{right.toFixed(2)}</text>
            </g>
          )}
          <SteerArrow x={x} y={axleY - size * NANO_FRONT - 2} turn={error} max={maxErr} />
          <text x={x} y={sy + 46} className="sim__small" textAnchor="middle" style={{pointerEvents: 'none'}}>drag the robot</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">{two ? 'Left minus right' : 'Left sensor and setpoint'}</div>
          <div className="lfSim__rows">
            <span className="sim__dashKey" style={{color: PURPLE}}>Left</span>
            <ReadingBar value={left} color={PURPLE} setpoint={two ? undefined : EDGE} />
            <span className="lfSim__num">{left.toFixed(2)}</span>
            {two ? (
              <>
                <span className="sim__dashKey" style={{color: CYAN}}>Right</span>
                <ReadingBar value={right} color={CYAN} />
                <span className="lfSim__num">{right.toFixed(2)}</span>
              </>
            ) : (
              <>
                <span className="sim__dashKey" style={{color: '#fbbf24'}}>Setpoint</span>
                <span />
                <span className="lfSim__num">{EDGE.toFixed(2)}</span>
              </>
            )}
          </div>
          <div className="lfSim__eq">
            error = {left.toFixed(2)} − {two ? right.toFixed(2) : EDGE.toFixed(2)}
          </div>
          <div className="lfSim__error" style={{color: col}}>{fmt(error)}</div>
          <div className="lfSim__word" style={{color: col}}>{word}</div>
        </div>
        <div className="sim__controls">
          <label className="sim__slider">
            Slide the robot
            <input type="range" min={tapeX - 190} max={tapeX + 190} value={Math.round(x)}
                   onChange={(e) => setX(Number(e.target.value))} />
          </label>
          <div className="sim__buttons">
            {presets.map((p) => (
              <button key={p.label} type="button" className="sim__btn sim__btn--quiet" onClick={() => setX(p.x)}>{p.label}</button>
            ))}
          </div>
          <div className="lfSim__key">
            <span style={{color: LEFT_COL}}>■ plus: steer left</span>
            <span style={{color: '#10b981'}}>■ zero: straight</span>
            <span style={{color: RIGHT_COL}}>■ minus: steer right</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ---------- The follower on a taped loop ---------- */

const K = 5.6; // px per cm
const OX = -13;
const OY = -24;
const P = (x, y) => [OX + x * K, OY + y * K];
const TRACK_D = `M ${TRACK.map((p) => P(p[0], p[1]).map((v) => v.toFixed(1)).join(' ')).join(' L ')} Z`;

// Gain slider: 0..100 maps to 0.1..about 16, evenly by ratio.
const toGain = (s) => 0.1 * 10 ** ((s / 100) * 2.2);
const toSlider = (g) => Math.round((Math.log10(g / 0.1) / 2.2) * 100);
const gainText = (g) => (g < 1 ? g.toFixed(2) : g < 10 ? g.toFixed(1) : g.toFixed(0));

const NOSE = NANO_FRONT * LS.robotCm; // cm ahead of the axle

export function LineFollowSim({sensors = 1, compare = false, gains, startGain, startStraight = 0.3}) {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [mode, setMode] = React.useState(sensors === 2 ? 'two' : 'one');
  const presets = gains || (mode === 'two' ? [0.1, 2, 16] : [0.2, 1, 4]);
  const [gain, setGain] = React.useState(startGain || (sensors === 2 ? 2 : 1));
  const [straight, setStraight] = React.useState(startStraight);
  const [running, setRunning] = React.useState(false);
  const [fast, setFast] = React.useState(false);
  const world = React.useRef(null);
  const [, force] = React.useReducer((n) => n + 1, 0);

  const fresh = (m = mode) => {
    const w = newRobot(m);
    w.trail = [];
    w.hist = [];
    w.acc = 0;
    w.flips = [];
    w.lastSign = 0;
    return w;
  };
  if (!world.current) world.current = fresh();

  const reset = (m = mode) => { world.current = fresh(m); setRunning(false); force(); };
  const pickMode = (m) => { setMode(m); setGain(m === 'two' ? 2 : 1); reset(m); };
  // A new gain or speed starts the robot over from the start, so each run
  // shows one setting from start to finish. It keeps running if it was.
  const restart = () => { world.current = fresh(); force(); };
  const changeGain = (g) => { setGain(g); restart(); };
  const changeStraight = (v) => { setStraight(v); restart(); };

  useFrame(visible && running, (dt) => {
    const w = world.current;
    const n = Math.max(1, Math.ceil(dt * 240)) * (fast ? 4 : 1);
    const h = dt / Math.max(1, Math.ceil(dt * 240));
    for (let k = 0; k < n && !w.lost; k++) {
      step(w, h, {mode, gain, straight});
      const nx = w.x + NOSE * Math.cos(w.h);
      const ny = w.y - NOSE * Math.sin(w.h);
      const last = w.trail[w.trail.length - 1];
      if (!last || Math.hypot(nx - last[0], ny - last[1]) > 0.5) {
        w.trail.push([nx, ny]);
        if (w.trail.length > 1400) w.trail.shift();
      }
      const sg = Math.abs(w.turn) > 0.02 ? Math.sign(w.turn) : 0;
      if (sg && sg !== w.lastSign) { w.flips.push(w.t); w.lastSign = sg; }
      w.acc += h;
      if (w.acc >= 0.05) {
        w.acc = 0;
        w.hist.push(w.error);
        if (w.hist.length > 200) w.hist.shift();
      }
    }
    while (w.flips.length && w.flips[0] < w.t - 2) w.flips.shift();
    if (w.lost) setRunning(false);
    force();
  });

  const w = world.current;
  const deg = (-w.h * 180) / Math.PI;
  const [px, py] = P(w.x, w.y);
  const sp = sensorPoints(w);
  const [lpx, lpy] = P(sp.left.x, sp.left.y);
  const [rpx, rpy] = P(sp.right.x, sp.right.y);
  const two = mode === 'two';
  const maxErr = two ? 0.8 : 0.4;
  const laps = w.dist / TRACK_LENGTH;
  const wiggling = w.flips.length >= 10; // 5 or more swings a second
  let verdict = null;
  if (w.lost) verdict = {ok: false, text: 'Lost the line.'};
  else if (w.t > 2 && wiggling) verdict = {ok: false, text: 'Following, but wiggling side to side.'};
  else if (w.t > 2) verdict = {ok: true, text: 'Following smoothly.'};

  return (
    <figure className="sim lfSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 340" className="sim__svg" role="img"
             aria-label={`A loop of black tape seen from above, with one tight curve, wide curves and a bend the other way. The robot follows it with ${two ? 'both line sensors, the line running between them' : 'its left sensor on the line\'s left edge'}. Pick a gain and run: with too small a gain the robot can't turn enough on the tight curve and leaves the line; with a middle gain it follows smoothly; with a big gain it wiggles from side to side. A blue trail shows the path of the robot's front.`}>
          <rect x="0" y="0" width="680" height="340" className="sim__bg" />
          <rect x="20" y="10" width="640" height="320" rx="12" fill="#fbfbf8" stroke="#d6d8db" />
          <path d={TRACK_D} fill="none" stroke="#151515" strokeWidth={LS.tapeCm * K} strokeLinejoin="round" />
          {w.trail.length > 1 && (
            <polyline points={w.trail.map((p) => P(p[0], p[1]).map((v) => v.toFixed(1)).join(',')).join(' ')}
                      fill="none" stroke="#2563eb" strokeWidth="2" opacity="0.75" strokeLinejoin="round" />
          )}
          <g transform={`translate(${px} ${py}) rotate(${deg})`}>
            <XrpNanoTop size={LS.robotCm * K} />
          </g>
          <rect x={lpx - 4} y={lpy - 4} width="8" height="8" rx="1.5" fill={PURPLE} stroke="#fff" strokeWidth="1.5" />
          {two && <rect x={rpx - 4} y={rpy - 4} width="8" height="8" rx="1.5" fill={CYAN} stroke="#fff" strokeWidth="1.5" />}
          {!running && w.t === 0 && (
            <text x="340" y="190" className="sim__label" textAnchor="middle">Pick a gain, then press Run</text>
          )}
          {w.lost && (
            <text x="340" y="190" className="sim__label" textAnchor="middle" fill="#d1182c">Lost the line. Press Reset.</text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">The program's numbers</div>
          <div className="lfSim__rows">
            <span className="sim__dashKey" style={{color: PURPLE}}>Left</span>
            <ReadingBar value={w.reading.left} color={PURPLE} setpoint={two ? undefined : EDGE} />
            <span className="lfSim__num">{w.reading.left.toFixed(2)}</span>
            {two && (
              <>
                <span className="sim__dashKey" style={{color: CYAN}}>Right</span>
                <ReadingBar value={w.reading.right} color={CYAN} />
                <span className="lfSim__num">{w.reading.right.toFixed(2)}</span>
              </>
            )}
            <span className="sim__dashKey">Error</span>
            <span />
            <span className="lfSim__num">{fmt(w.error)}</span>
            <span className="sim__dashKey">Turn</span>
            <span />
            <span className="lfSim__num" style={{color: Math.abs(w.turn) < 0.02 ? '#10b981' : w.turn > 0 ? '#93b4ff' : RIGHT_COL}}>{fmt(w.turn)}</span>
          </div>
          <Sparkline series={[w.hist]} min={-maxErr} max={maxErr} threshold={0} colors={['#e8edf2']} />
          <div className="sim__stat">Error over time · laps: <strong>{laps.toFixed(1)}</strong></div>
          {verdict && <div className={'shapeSim__verdict' + (verdict.ok ? ' is-ok' : '')}>{verdict.text}</div>}
        </div>
        <div className="sim__controls">
          {compare && (
            <div className="sim__buttons">
              <button type="button" className={'sim__btn' + (mode === 'one' ? ' is-active' : '')} onClick={() => pickMode('one')}>One sensor</button>
              <button type="button" className={'sim__btn' + (mode === 'two' ? ' is-active' : '')} onClick={() => pickMode('two')}>Two sensors</button>
            </div>
          )}
          <ul className="sim__steps sim__steps--loop shapeSim__code">
            <li>Repeat forever:</li>
            <li className="shapeSim__in1">error = {two ? 'Left − Right' : `Left − ${EDGE.toFixed(1)}`}</li>
            <li className="shapeSim__in1">Arcade  Straight: {straight.toFixed(2)}  Turn: error × {gainText(gain)}</li>
          </ul>
          <label className="sim__slider">
            Gain: {gainText(gain)}
            <input type="range" min="0" max="100" value={toSlider(gain)} onChange={(e) => changeGain(toGain(Number(e.target.value)))} />
          </label>
          <div className="sim__buttons">
            {presets.map((g) => (
              <button key={g} type="button" className={'sim__btn sim__btn--quiet' + (Math.abs(g - gain) < 1e-6 ? ' is-active' : '')}
                      onClick={() => changeGain(g)}>Gain {gainText(g)}</button>
            ))}
          </div>
          <label className="sim__slider">
            Straight: {straight.toFixed(2)}
            <input type="range" min="0.15" max="0.7" step="0.05" value={straight} onChange={(e) => changeStraight(Number(e.target.value))} />
          </label>
          <div className="sim__buttons">
            <button type="button" className={'sim__btn' + (running ? ' is-active' : '')} disabled={w.lost}
                    onClick={() => setRunning((r) => !r)}>{running ? '❚❚ Pause' : '▶ Run'}</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={() => reset()}>Reset</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={() => setFast((f) => !f)}>
              {fast ? 'Normal speed' : 'Fast forward ×4'}
            </button>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default LineFollowSim;
