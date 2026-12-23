import React from 'react';
import {XrpNanoTop, NANO_FRONT} from './XrpNano';
import {useVisible, useFrame, Sparkline} from './SensorSims';
import {clamp, LS} from './lineFollowCore';

/**
 * Proportional stopping for Lesson 3-2.
 *
 *   <ProportionalStopSim />   the robot drives at a wall and stops at a setpoint
 *                             using effort = error × gain. A gain slider and three
 *                             presets: too low stops short, about right stops
 *                             smoothly, too high overshoots and rocks back and forth.
 *
 *   <DeadBandSim />           why a tiny effort doesn't move the robot: the push
 *                             has to beat the grip that holds the wheel still.
 *
 * The model is a guess until a Nano is measured: top speed 40 cm/s at effort 1,
 * the motors take about 0.15 s to change speed, the rangefinder's reading is about
 * 0.1 s old, and an effort smaller than 0.12 doesn't move the robot.
 */

const SETPOINT = 28; // cm, about 11 inches
const START = 100; // cm from the wall
const TOP = 40; // cm/s at effort 1
const LAG = 0.15; // s
const DELAY = 0.1; // s
const DEAD = 0.12; // smallest effort that moves the robot

const K = 5.4; // px per cm
const WALL_X = 640;
const ROAD_Y = 150;
const NOSE = NANO_FRONT * LS.robotCm; // cm ahead of the axle
const xOf = (d) => WALL_X - d * K; // screen x of a point d cm from the wall

const GO = '#10b981'; // forward
const BACK = '#f59e0b'; // backward
const ERR = '#2563eb';
const AMBER = '#fbbf24';

// Gain slider: 0..100 maps to 0.005..1, evenly by ratio.
const toGain = (s) => 0.005 * 10 ** ((s / 100) * 2.3);
const toSlider = (g) => Math.round((Math.log10(g / 0.005) / 2.3) * 100);
const gainText = (g) => (g < 0.1 ? g.toFixed(3).replace(/0$/, '') : g.toFixed(2).replace(/0$/, ''));
const sign = (v, d = 0) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);

function fresh() {
  return {t: 0, d: START, v: 0, meas: START, q: [], effort: 0, hist: [], acc: 0,
    flips: 0, lastSign: 0, still: 0, minD: START, done: false, crashed: false};
}

function step(w, dt, gain) {
  w.q.push([w.t, w.d]);
  while (w.q.length && w.q[0][0] <= w.t - DELAY) w.meas = w.q.shift()[1];
  const error = w.meas - SETPOINT;
  const asked = clamp(error * gain, -1, 1);
  w.asked = asked;
  w.error = error;
  const effort = Math.abs(asked) < DEAD ? 0 : asked;
  w.effort = effort;
  const s = Math.sign(effort);
  if (s && s !== w.lastSign) { if (w.lastSign) w.flips += 1; w.lastSign = s; }
  w.v += ((TOP * effort - w.v) * dt) / LAG;
  w.d -= w.v * dt;
  w.t += dt;
  w.minD = Math.min(w.minD, w.d);
  if (w.d <= 0.5) { w.d = 0.5; w.v = 0; w.crashed = true; w.done = true; }
  w.still = effort === 0 && Math.abs(w.v) < 0.3 ? w.still + dt : 0;
  if (w.still > 0.6) w.done = true;
  if (w.t > 20) { w.done = true; w.timeout = true; }
}

// A bar for a value from -1 to 1, filled from the middle.
function EffortBar({value}) {
  const c = 60;
  const wpx = Math.abs(value) * 60;
  return (
    <svg viewBox="0 0 120 14" className="lfSim__bar" aria-hidden="true">
      <rect x="0" y="2" width="120" height="10" rx="5" fill="#111820" />
      <rect x={c - DEAD * 60} y="2" width={DEAD * 120} height="10" fill="#3a4450" />
      <rect x={value >= 0 ? c : c - wpx} y="2" width={wpx} height="10" rx="3" fill={value >= 0 ? GO : BACK} />
      <line x1={c} x2={c} y1="0" y2="14" stroke="#e8edf2" strokeWidth="1.5" />
    </svg>
  );
}

function DistBar({value, color, mark}) {
  return (
    <svg viewBox="0 0 120 14" className="lfSim__bar" aria-hidden="true">
      <rect x="0" y="2" width="120" height="10" rx="5" fill="#111820" />
      <rect x="0" y="2" width={120 * clamp(value / START, 0, 1)} height="10" rx="5" fill={color} />
      {mark !== undefined && <line x1={(120 * mark) / START} x2={(120 * mark) / START} y1="0" y2="14" stroke={AMBER} strokeWidth="2" />}
    </svg>
  );
}

// A horizontal arrow from x1 to x2 at height y with a label above it.
function Span({x1, x2, y, color, label, dashed}) {
  const dir = Math.sign(x2 - x1) || 1;
  const long = Math.abs(x2 - x1) > 16;
  return (
    <g>
      <line x1={x1} x2={x1} y1={y - 7} y2={y + 7} stroke={color} strokeWidth="2" />
      {long && (
        <g>
          <line x1={x1} x2={x2 - dir * 9} y1={y} y2={y} stroke={color} strokeWidth="3" strokeDasharray={dashed ? '6 5' : undefined} />
          <path d={`M ${x2} ${y} L ${x2 - dir * 11} ${y - 6} L ${x2 - dir * 11} ${y + 6} Z`} fill={color} />
        </g>
      )}
      <text x={(x1 + x2) / 2} y={y - 10} textAnchor="middle" className="stopSim__tag" fill={color}>{label}</text>
    </g>
  );
}

export function ProportionalStopSim({gains = [0.01, 0.05, 0.5], startGain = 0.05}) {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [gain, setGain] = React.useState(startGain);
  const [running, setRunning] = React.useState(false);
  const [fast, setFast] = React.useState(false);
  const world = React.useRef(null);
  const [, force] = React.useReducer((n) => n + 1, 0);
  if (!world.current) world.current = fresh();

  const reset = () => { world.current = fresh(); setRunning(false); force(); };
  // A new gain starts the robot over, so each run shows one gain from start to stop.
  const changeGain = (g) => { setGain(g); world.current = fresh(); force(); };

  useFrame(visible && running, (dt) => {
    const w = world.current;
    const n = Math.max(1, Math.ceil(dt * 500)) * (fast ? 4 : 1);
    const h = dt / Math.max(1, Math.ceil(dt * 500));
    for (let k = 0; k < n && !w.done; k++) {
      step(w, h, gain);
      w.acc += h;
      if (w.acc >= 0.1) {
        w.acc = 0;
        w.hist.push(w.d);
        if (w.hist.length > 240) w.hist.shift();
      }
    }
    if (w.done) setRunning(false);
    force();
  });

  const w = world.current;
  const error = w.t === 0 ? START - SETPOINT : w.error;
  const asked = w.t === 0 ? clamp((START - SETPOINT) * gain, -1, 1) : w.asked;
  const noseX = xOf(w.d);
  const axleX = noseX - NOSE * K;
  const size = LS.robotCm * K;
  const spX = xOf(SETPOINT);
  const effCol = w.effort === 0 ? '#9aa5b1' : w.effort > 0 ? GO : BACK;
  const arrowLen = Math.abs(w.effort) * 70;

  let verdict = null;
  const short = w.d - SETPOINT;
  if (w.crashed) verdict = {ok: false, text: 'Hit the wall.'};
  else if (w.timeout) verdict = {ok: false, text: 'Still rocking back and forth after 20 seconds.'};
  else if (w.done && w.flips >= 3) verdict = {ok: false, text: 'Rocked back and forth many times before it settled.'};
  else if (w.done && w.flips >= 1) verdict = {ok: true, text: 'Went past the setpoint, backed up, then stopped.'};
  else if (w.done && short > 3) verdict = {ok: false, text: `Stopped ${short.toFixed(0)} cm short. The effort got too small to move the robot.`};
  else if (w.done) verdict = {ok: true, text: 'Stopped smoothly at the setpoint.'};
  else if (w.t > 0 && w.flips >= 3) verdict = {ok: false, text: 'Rocking back and forth past the setpoint.'};

  return (
    <figure className="sim lfSim stopSim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 270" className="sim__svg" role="img"
             aria-label="The robot seen from above, driving toward a wall on the right. A dashed line marks the setpoint, 28 centimeters from the wall. A blue arrow from the robot's front to the setpoint shows the error, and a green arrow in front of the robot shows its effort. As the robot gets closer, both arrows get shorter and the robot slows down. With a small gain it stops before the setpoint. With a middle gain it slows smoothly and stops at the setpoint. With a big gain it rushes past, backs up, and rocks back and forth.">
          <rect x="0" y="0" width="680" height="270" className="sim__bg" />
          <rect x="16" y="64" width={WALL_X - 16} height="170" rx="10" fill="#fbfbf8" stroke="#d6d8db" />
          {/* wall */}
          <rect x={WALL_X} y="46" width="22" height="206" fill="#8a6f55" />
          <rect x={WALL_X} y="46" width="5" height="206" fill="#6d5642" />
          <text x={WALL_X + 11} y="36" textAnchor="middle" className="sim__small">wall</text>
          {/* cm ticks from the wall */}
          {[0, 20, 40, 60, 80, 100].map((c) => (
            <g key={c}>
              <line x1={xOf(c)} x2={xOf(c)} y1="226" y2="234" stroke="#9aa5b1" strokeWidth="1.5" />
              {c < 100 && <text x={xOf(c)} y="252" textAnchor="middle" className="sim__small">{c}</text>}
            </g>
          ))}
          <text x="24" y="252" className="sim__small">cm from the wall</text>
          {/* setpoint */}
          <line x1={spX} x2={spX} y1="64" y2="234" stroke={AMBER} strokeWidth="3" strokeDasharray="8 6" />
          <text x={spX} y="58" textAnchor="middle" className="stopSim__tag" fill="#d97706">setpoint {SETPOINT} cm</text>
          {/* error: from the robot's front to the setpoint */}
          <Span x1={noseX} x2={spX} y={98} color={ERR} label={`error ${sign(error)} cm`} />
          {/* the robot */}
          <g transform={`translate(${axleX} ${ROAD_Y + 24})`}>
            <XrpNanoTop size={size} />
          </g>
          {/* effort arrow ahead of (or behind) the robot */}
          {arrowLen > 4 ? (
            <g>
              {w.effort > 0 ? (
                <Span x1={noseX + 6} x2={noseX + 6 + arrowLen} y={ROAD_Y + 24} color={effCol} label="" />
              ) : (
                <Span x1={axleX - size * 0.45} x2={axleX - size * 0.45 - arrowLen} y={ROAD_Y + 24} color={effCol} label="" />
              )}
            </g>
          ) : null}
          {!running && w.t === 0 && (
            <text x="300" y="44" className="sim__label" textAnchor="middle">Pick a gain, then press Run</text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">The program's numbers</div>
          <div className="lfSim__rows">
            <span className="sim__dashKey">Distance</span>
            <DistBar value={w.meas} color="#8b5cf6" mark={SETPOINT} />
            <span className="lfSim__num">{w.meas.toFixed(0)} cm</span>
            <span className="sim__dashKey" style={{color: '#93b4ff'}}>Error</span>
            <DistBar value={Math.max(0, error)} color={ERR} />
            <span className="lfSim__num" style={{color: '#93b4ff'}}>{sign(error)}</span>
            <span className="sim__dashKey">Effort</span>
            <EffortBar value={asked} />
            <span className="lfSim__num" style={{color: Math.abs(asked) < DEAD ? '#9aa5b1' : asked > 0 ? GO : BACK}}>{sign(asked, 2)}</span>
          </div>
          <div className="lfSim__eq">{sign(error)} × {gainText(gain)} = {sign(error * gain, 2)}{Math.abs(error * gain) > 1 ? `, limited to ${sign(asked, 0)}` : ''}</div>
          <Sparkline series={[w.hist]} min={0} max={START} threshold={SETPOINT} colors={['#c4b5fd']} />
          <div className="sim__stat">Distance over time · dashed line: setpoint</div>
          {verdict && <div className={'shapeSim__verdict' + (verdict.ok ? ' is-ok' : '')}>{verdict.text}</div>}
        </div>
        <div className="sim__controls">
          <div className="sim__buttons">
            <button type="button" className={'sim__btn' + (running ? ' is-active' : '')} disabled={w.done}
                    onClick={() => setRunning((r) => !r)}>{running ? '❚❚ Pause' : '▶ Run'}</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={reset}>Reset</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={() => setFast((f) => !f)}>
              {fast ? 'Normal speed' : 'Fast forward ×4'}
            </button>
          </div>
          <label className="sim__slider">
            Gain: {gainText(gain)}
            <input type="range" min="0" max="100" value={toSlider(gain)} onChange={(e) => changeGain(toGain(Number(e.target.value)))} />
          </label>
          <div className="sim__buttons">
            {gains.map((g) => (
              <button key={g} type="button" className={'sim__btn sim__btn--quiet' + (Math.abs(g - gain) < 1e-9 ? ' is-active' : '')}
                      onClick={() => changeGain(g)}>Gain {gainText(g)}</button>
            ))}
          </div>
          <div className="lfSim__key">
            <span style={{color: GO}}>■ forward</span>
            <span style={{color: BACK}}>■ backward</span>
            <span style={{color: '#9aa5b1'}}>■ too small to move</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ---------- Why a tiny effort doesn't move the robot ---------- */

export function DeadBandSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [effort, setEffort] = React.useState(0.05);
  const [, force] = React.useReducer((n) => n + 1, 0);
  const w = React.useRef({x: 0, v: 0}).current;
  const moves = effort >= DEAD;
  const target = moves ? TOP * effort : 0;

  useFrame(visible && (moves || w.v > 0.1), (dt) => {
    w.v += ((target - w.v) * dt) / LAG;
    w.x += w.v * dt;
    force();
  });

  const R = 62;
  const cx = 300;
  const cy = 112;
  const floor = cy + R;
  const px = (v) => v * 560; // arrow length for an effort
  const push = px(effort);
  const grip = Math.min(push, px(DEAD));
  const spin = ((w.x / 5.5) * 180) / Math.PI / 2;
  const mark = 46;
  const off = (w.x * 9) % mark;
  const arrow = (x1, x2, y, col) => {
    const dir = Math.sign(x2 - x1) || 1;
    if (Math.abs(x2 - x1) < 6) return null;
    return (
      <g>
        <line x1={x1} x2={x2 - dir * 9} y1={y} y2={y} stroke={col} strokeWidth="8" />
        <path d={`M ${x2} ${y} L ${x2 - dir * 14} ${y - 11} L ${x2 - dir * 14} ${y + 11} Z`} fill={col} />
      </g>
    );
  };

  return (
    <figure className="sim" ref={wrap}>
      <div className="sim__stage">
        <svg viewBox="0 0 680 210" className="sim__svg" role="img"
             aria-label="One wheel of the robot, seen from the side. A green arrow shows how hard the motor pushes. A gray arrow shows the grip of the gears and floor holding the wheel back. While the push is smaller than about 0.12 effort, the two match and the wheel stays still. Once the push is bigger than the grip, the wheel rolls.">
          <rect x="0" y="0" width="680" height="210" className="sim__bg" />
          <rect x="0" y={floor} width="680" height={210 - floor} className="sim__floor" />
          {Array.from({length: 17}, (_, i) => (
            <line key={i} x1={i * mark - off} x2={i * mark - off - 12} y1={floor + 4} y2={floor + 18} className="sim__tick" />
          ))}
          <g transform={`translate(${cx} ${cy}) rotate(${spin.toFixed(1)})`}>
            <circle r={R - 5} fill="#e5e8eb" stroke="#2b2f33" strokeWidth="10" />
            {[0, 60, 120].map((a) => <line key={a} x1={-R + 12} x2={R - 12} y1="0" y2="0" stroke="#6b7480" strokeWidth="7" transform={`rotate(${a})`} />)}
            <circle cx={R - 5} cy="0" r="6" fill={AMBER} />
            <circle r="10" fill="#2b2f33" />
          </g>
          {arrow(cx + R + 8, cx + R + 8 + push, cy, GO)}
          {arrow(cx - R - 8, cx - R - 8 - grip, cy, '#6b7480')}
          <text x={cx + R + 10} y={cy - 22} className="sim__label" fill="#0b7a55">push {effort.toFixed(2)}</text>
          <text x={cx - R - 10} y={cy - 22} className="sim__label" textAnchor="end">holding back</text>
          <text x="20" y="30" className="sim__label">{moves ? 'The push wins. The wheel rolls.' : effort === 0 ? 'No push.' : 'Motor on, wheel still.'}</text>
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__controls">
          <label className="sim__slider">
            <span>Effort: <strong>{effort.toFixed(2)}</strong></span>
            <input type="range" min="0" max="40" value={Math.round(effort * 100)} onChange={(e) => setEffort(Number(e.target.value) / 100)} />
          </label>
        </div>
      </div>
    </figure>
  );
}

export default ProportionalStopSim;
