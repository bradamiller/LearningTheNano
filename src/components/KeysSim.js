import React from 'react';
import {XrpNanoTop} from './XrpNano';
import {useVisible, useFrame} from './SensorSims';
import {EffortBar, WheelArrow, sign} from './DriveSims';
import {LS} from './lineFollowCore';
import {newDrive, drive, clamp} from './driveCore';
import {keysToStick, arcadeNow} from './keysCore';

/**
 * <KeysSim /> — Lesson 6-1. The student drives the Nano with the W, A, S and D keys
 * (on screen, or the real ones once the drawing has been clicked) or with a stick
 * to drag. It shows each step of the way: the control, the two numbers that the
 * program reads (Joystick Y1 and X1), and the effort that Arcade gives each wheel.
 * A list of moves to find includes one that keys can't do. The math is in
 * keysCore.js; the robot model is the one from Lesson 2-1 (driveCore.js).
 */

const W = 480;
const H = 270;
const K = 3.9; // px per cm
const SIZE = LS.robotCm * K;
const KEYS = [
  {code: 'KeyW', letter: 'W', does: 'forward'},
  {code: 'KeyA', letter: 'A', does: 'left'},
  {code: 'KeyS', letter: 'S', does: 'back'},
  {code: 'KeyD', letter: 'D', does: 'right'},
];
const isKey = (code) => KEYS.some((k) => k.code === code);
const GOALS = [
  {label: 'Forward', is: (y, x) => y > 0.7 && !x},
  {label: 'Backward', is: (y, x) => y < -0.7 && !x},
  {label: 'Spin in place', is: (y, x) => !y && x},
  {label: 'Turn while driving', is: (y, x) => y && x},
  {label: 'Creep straight ahead', is: (y, x) => y > 0 && y <= 0.4 && !x},
];

/* ---------- the stick ---------- */

const PAD = 60; // how far the knob travels, in the drawing's units

function Stick({x1, y1, onMove, onRelease}) {
  const ref = React.useRef(null);
  const drag = React.useRef(false);
  const move = (e) => {
    const m = ref.current.getScreenCTM();
    if (!m) return;
    let x = ((e.clientX - m.e) / m.a - 85) / PAD;
    let y = ((e.clientY - m.f) / m.d - 85) / PAD;
    const far = Math.hypot(x, y);
    if (far > 1) { x /= far; y /= far; }
    // Steps of 0.05, with a little help to go exactly straight.
    const snap = (v) => (Math.abs(v) < 0.12 ? 0 : Math.round(v * 20) / 20);
    onMove(-snap(x) || 0, -snap(y) || 0);
  };
  const up = () => { if (drag.current) { drag.current = false; onRelease(); } };
  return (
    <svg ref={ref} viewBox="0 0 170 170" className="keysSim__stick" role="img" aria-label="A joystick to drag. Let go and it springs back to the middle."
         onPointerDown={(e) => { drag.current = true; if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
         onMouseDown={(e) => e.preventDefault() /* or the drag selects the page, and the next one moves that selection instead of the stick */}
         onPointerMove={(e) => { if (drag.current) move(e); }}
         onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <circle cx="85" cy="85" r="82" className="keysSim__well" />
      <line x1="85" x2="85" y1="12" y2="158" className="keysSim__cross" />
      <line x1="12" x2="158" y1="85" y2="85" className="keysSim__cross" />
      <circle cx={85 - x1 * PAD} cy={85 - y1 * PAD} r="24" className="keysSim__knob" />
    </svg>
  );
}

export default function KeysSim() {
  const wrap = React.useRef(null);
  const visible = useVisible(wrap);
  const [mode, setMode] = React.useState('keys');
  const [held, setHeld] = React.useState({});
  const [stick, setStick] = React.useState({x1: 0, y1: 0});
  const [focus, setFocus] = React.useState(false);
  const [, force] = React.useReducer((n) => n + 1, 0);
  const fresh = () => ({r: newDrive(0, 0, Math.PI / 2), cx: 0, cy: 0, trail: [[0, 0]]});
  const world = React.useRef(null);
  if (!world.current) world.current = fresh();
  const found = React.useRef(GOALS.map(() => 0));
  const w = world.current;

  const {x1, y1} = mode === 'keys' ? keysToStick(held) : stick;
  const [left, right] = arcadeNow(y1, x1);
  const moving = left !== 0 || right !== 0 || Math.abs(w.r.vl) + Math.abs(w.r.vr) > 0.2;

  const press = (code, on) => setHeld((h) => (!!h[code] === on ? h : {...h, [code]: on}));
  const letGo = () => { setHeld({}); setStick({x1: 0, y1: 0}); };
  const pick = (m) => { letGo(); setMode(m); };
  const reset = () => { world.current = fresh(); letGo(); found.current = GOALS.map(() => 0); force(); };

  // The real keys work once the drawing or a key on screen has been clicked.
  const onKey = (on) => (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const own = e.target && e.target.dataset ? e.target.dataset.code : null;
    if (mode === 'keys' && isKey(e.code)) press(e.code, on);
    else if (own && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); press(own, on); }
  };

  useFrame(visible && moving, (dt) => {
    const n = Math.max(1, Math.ceil(dt * 250));
    for (let k = 0; k < n; k += 1) drive(w.r, dt / n, left, right);
    const roomX = (W / 2 - 90) / K;
    const roomY = (H / 2 - 70) / K;
    w.cx = clamp(w.cx, w.r.x - roomX, w.r.x + roomX);
    w.cy = clamp(w.cy, w.r.y - roomY, w.r.y + roomY);
    const last = w.trail[w.trail.length - 1];
    if (Math.hypot(w.r.x - last[0], w.r.y - last[1]) > 0.7) {
      w.trail.push([w.r.x, w.r.y]);
      if (w.trail.length > 400) w.trail.shift();
    }
    GOALS.forEach((g, i) => { if (g.is(y1, x1)) found.current[i] += dt; });
    force();
  });

  const X = (x) => W / 2 + (x - w.cx) * K;
  const Y = (y) => H / 2 + (y - w.cy) * K;
  const grid = 10 * K;
  const gx = ((X(0) % grid) + grid) % grid;
  const gy = ((Y(0) % grid) + grid) % grid;
  const reads = (v) => <span className={'keysSim__num' + (v ? ' is-on' : '')}>{sign(v)}</span>;

  return (
    <figure className="sim driveSim keysSim" ref={wrap} onKeyDown={onKey(true)} onKeyUp={onKey(false)} 
            onBlur={(e) => { if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget)) setHeld({}); }}>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="sim__stage keysSim__stage" tabIndex={mode === 'keys' ? 0 : undefined} role="group"
           aria-label={mode === 'keys' ? 'The robot. Click here, then hold W, A, S or D to drive.' : 'The robot'}
           onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="sim__svg" role="img"
             aria-label="The Nano seen from above on a grid floor, driven by keys or by a stick. An arrow at each wheel shows its effort. W drives forward, S backward, A spins left and D spins right. Two keys at once turn while driving. A key always gives full effort, but a stick can give any amount.">
          <rect x="0" y="0" width={W} height={H} fill="#fbfbf8" />
          <g className="shapeSim__grid">
            {Array.from({length: Math.ceil(W / grid) + 1}, (_, i) => <line key={`x${i}`} x1={gx + (i - 1) * grid} x2={gx + (i - 1) * grid} y1="0" y2={H} />)}
            {Array.from({length: Math.ceil(H / grid) + 1}, (_, i) => <line key={`y${i}`} y1={gy + (i - 1) * grid} y2={gy + (i - 1) * grid} x1="0" x2={W} />)}
          </g>
          {w.trail.length > 1 && (
            <polyline points={w.trail.concat([[w.r.x, w.r.y]]).map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')} className="sim__trail" />
          )}
          <g transform={`translate(${X(w.r.x).toFixed(2)} ${Y(w.r.y).toFixed(2)}) rotate(${((-w.r.h * 180) / Math.PI).toFixed(2)}) scale(0.85)`}>
            <XrpNanoTop size={SIZE / 0.85} />
            <WheelArrow y={-SIZE * 0.86} effort={left} />
            <WheelArrow y={SIZE * 0.86} effort={right} />
          </g>
          {mode === 'keys' && (
            <text x="14" y={H - 14} className="sim__small">{focus ? 'Your real W, A, S and D keys work now' : 'Click here to use your real keys'}</text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__controls keysSim__controls">
          <div className="sim__buttons">
            <button type="button" aria-pressed={mode === 'keys'} className={'sim__btn' + (mode === 'keys' ? ' is-active' : ' sim__btn--quiet')} onClick={() => pick('keys')}>Keys</button>
            <button type="button" aria-pressed={mode === 'stick'} className={'sim__btn' + (mode === 'stick' ? ' is-active' : ' sim__btn--quiet')} onClick={() => pick('stick')}>Gamepad stick</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={reset}>Start over</button>
          </div>
          {mode === 'keys' ? (
            <div className="keysSim__keys">
              {KEYS.map((k) => (
                <button key={k.code} type="button" data-code={k.code} className={`keysSim__key keysSim__key--${k.letter}${held[k.code] ? ' is-down' : ''}`}
                        aria-pressed={!!held[k.code]} aria-label={`Hold ${k.letter}: ${k.does}`}
                        onPointerDown={(e) => { if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); press(k.code, true); }}
                        onPointerUp={() => press(k.code, false)} onPointerCancel={() => press(k.code, false)} onLostPointerCapture={() => press(k.code, false)}
                        onMouseDown={(e) => e.preventDefault() /* keep the focus where it is, or its blur lets go of the key */}
                        onContextMenu={(e) => e.preventDefault()}>{k.letter}</button>
              ))}
            </div>
          ) : (
            <Stick x1={x1} y1={y1} onMove={(x, y) => setStick({x1: x, y1: y})} onRelease={() => setStick({x1: 0, y1: 0})} />
          )}
        </div>
        <div className="sim__dash">
          <div className="sim__dashTitle">1. The program reads</div>
          <div className="keysSim__reads">
            <span>Joystick Y1 {reads(y1)}</span>
            <span>Joystick X1 {reads(x1)}</span>
          </div>
          <div className="sim__dashTitle">2. Arcade tells the wheels</div>
          <div className="lfSim__rows">
            <span className="sim__dashKey">Left</span>
            <EffortBar value={left} />
            <span className="lfSim__num">{sign(left)}</span>
            <span className="sim__dashKey">Right</span>
            <EffortBar value={right} />
            <span className="lfSim__num">{sign(right)}</span>
          </div>
        </div>
        <div className="driveSim__goals" aria-live="polite">
          <strong>Find all five:</strong>
          {GOALS.map((g, i) => {
            const ok = found.current[i] > 0.4;
            return <span key={g.label} className={'driveSim__goal' + (ok ? ' is-found' : '')}>{ok ? '✓' : '○'} {g.label}</span>;
          })}
        </div>
      </div>
    </figure>
  );
}
