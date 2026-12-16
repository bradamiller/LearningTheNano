import React from 'react';
import {XrpNanoTop} from './XrpNano';

/**
 * GyroHeadingSim — Lesson 2-3 (Turning with the IMU). How the gyro inside the
 * IMU gives the robot's heading.
 *
 * The gyro can't see which way the robot points. All it measures is how fast
 * the robot is turning right now (degrees per second). Many times a second the
 * robot adds up how far that is since the last check, and the running total is
 * the heading: how far the robot has turned since it started (or since the
 * heading was reset). So heading is relative, not a compass direction:
 * "Start facing a new way" puts the robot down pointing somewhere else and the
 * heading reads 0 again.
 *
 * The animation shows: the robot turning on the floor, a dashed 0° line where it
 * faced at the start, an arc from there to the heading, the gyro's turn rate and
 * the heading as numbers and little graphs, and the last few "+n°" additions.
 *
 *   <GyroHeadingSim />            hold Left / Right, or run 90° and 360° turns
 *   <GyroHeadingSim drift />      also offers the "real gyro drift" switch
 *
 * Positive = counterclockwise (turning left), as in ShapeSim and the Python
 * course; check on a Nano. The real gyro checks hundreds of times a second;
 * here it is 20 per second so the additions can be read.
 */

const VIEW = {w: 680, h: 360};
const CX = 300;
const CY = 185;
const ROBOT_PX = 120;
const LINE_PX = 160;
const ARC_PX = 100; // outside the robot, which reaches about 0.72 of its width ahead of the axle
const TICK_S = 0.05; // 20 checks a second in the picture
const HISTORY = 120; // ticks kept for the graphs (6 s)
const CHIPS = 8;
const DRIFT_DEG_S = 1.5; // exaggerated so it shows in a few seconds

const rad = (d) => (d * Math.PI) / 180;
const fmt = (n, dp = 0) => {
  const v = Number(n.toFixed(dp));
  return (Object.is(v, -0) ? 0 : v).toFixed(dp);
};
const signed = (n, dp = 0) => (n > 0.0001 ? '+' : '') + fmt(n, dp);

function useFrame(fn) {
  const fnRef = React.useRef(fn);
  fnRef.current = fn;
  React.useEffect(() => {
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
  }, []);
}

const fresh = (angle = 90) => ({
  angle, // which way the robot really faces, degrees counterclockwise from screen right
  start: angle, // which way it faced when the heading was last 0
  heading: 0, // the gyro's running total
  rate: 0, // what the gyro measured at the last check, °/s
  acc: 0, // time since the last check
  moved: 0, // how far it turned since the last check
  rates: [],
  headings: [],
  chips: [],
  hold: 0, // -1 right, +1 left, 0 none
  goal: null, // {dir, until} for a set turn, stopped by the heading
});

// A point on a circle about the robot, for an angle in math degrees.
const at = (deg, r) => [CX + r * Math.cos(rad(deg)), CY - r * Math.sin(rad(deg))];

function arcPath(from, sweep, r) {
  if (Math.abs(sweep) < 0.5) return '';
  const s = Math.max(-359.9, Math.min(359.9, sweep));
  const [x0, y0] = at(from, r);
  const [x1, y1] = at(from + s, r);
  const large = Math.abs(s) > 180 ? 1 : 0;
  const sweepFlag = s > 0 ? 0 : 1; // screen y is down, so counterclockwise is flag 0
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} ${sweepFlag} ${x1} ${y1}`;
}

function Spark({values, lo, hi, kind}) {
  const w = 216;
  const h = 46;
  const n = HISTORY;
  const y = (v) => h - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * h;
  const zero = y(0);
  const bw = w / n;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="sim__spark" aria-hidden="true">
      <rect x="0" y="0" width={w} height={h} className="sim__sparkBg" />
      <line x1="0" x2={w} y1={zero} y2={zero} className="gyroSim__zero" />
      {kind === 'bars'
        ? values.map((v, k) => {
          const x = w - (values.length - k) * bw;
          const top = Math.min(zero, y(v));
          return <rect key={k} x={x} y={top} width={Math.max(1, bw - 0.4)} height={Math.abs(y(v) - zero)}
                       className={v >= 0 ? 'gyroSim__barL' : 'gyroSim__barR'} />;
        })
        : values.length > 1 && (
          <polyline className="gyroSim__line"
                    points={values.map((v, k) => `${w - (values.length - 1 - k) * bw},${y(v)}`).join(' ')} />
        )}
    </svg>
  );
}

// One frame of the animation: dt seconds pass.
export function advance(p, dt, speed, drift) {
  let {angle, heading, rate, acc, moved, rates, headings, chips, goal} = p;
  let dir = goal ? goal.dir : p.hold;
  if (dir === 0 && !drift && moved === 0) {
    return rate === 0 && acc === 0 ? p : {...p, rate: 0, acc: 0};
  }
  // One check of the gyro: add what it felt since the last check.
  const check = () => {
    const add = moved + (drift ? DRIFT_DEG_S * acc : 0);
    rate = acc > 0 ? add / acc : 0;
    heading += add;
    rates = [...rates, rate].slice(-HISTORY);
    headings = [...headings, heading].slice(-HISTORY);
    if (Math.abs(add) > 0.0001) chips = [...chips, add].slice(-CHIPS);
    moved = 0;
    acc = 0;
  };
  if (dir === 0 && !drift) {
    check(); // the robot just stopped: count the last bit
    return {...p, heading, rate: 0, acc: 0, moved, rates, headings, chips};
  }
  let left = dt;
  while (left > 1e-9) {
    const step = Math.min(left, TICK_S - acc);
    let turn = speed * step;
    // a set turn stops when the heading (not the real angle) gets there
    if (goal) turn = Math.min(turn, Math.max(0, (goal.until - heading - moved) * dir));
    angle += dir * turn;
    moved += dir * turn;
    acc += step;
    left -= step;
    const reached = goal && (goal.until - heading - moved) * dir < 1e-6;
    if (acc >= TICK_S - 1e-9 || reached) {
      check();
      if (reached) {
        goal = null;
        dir = 0;
        if (!drift) left = 0;
      }
    }
  }
  return {...p, angle, heading, rate, acc, moved, rates, headings, chips, goal};
}

export function GyroHeadingSim({drift: offerDrift = true, label}) {
  const [s, setS] = React.useState(() => fresh());
  const [speed, setSpeed] = React.useState(90);
  const [drift, setDrift] = React.useState(false);

  useFrame((dt) => setS((p) => advance(p, dt, speed, drift)));

  const press = (d) => setS((p) => ({...p, hold: d, goal: null}));
  const release = () => setS((p) => ({...p, hold: 0}));
  const turnBy = (deg) => setS((p) => ({...p, hold: 0, goal: {dir: Math.sign(deg), until: p.heading + p.moved + deg}}));
  const resetHeading = () => setS((p) => ({...fresh(p.angle), chips: []}));
  const newWay = () => setS((p) => {
    let a;
    do { a = Math.round(Math.random() * 12) * 30; } while (Math.abs(((a - p.angle) % 360 + 360) % 360) < 40);
    return fresh(a);
  });

  const holdProps = (d) => ({
    onPointerDown: (e) => { e.preventDefault(); press(d); },
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
    onKeyDown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(d); } },
    onKeyUp: (e) => { if (e.key === ' ' || e.key === 'Enter') release(); },
    onContextMenu: (e) => e.preventDefault(),
  });

  const turning = s.hold !== 0 || s.goal !== null;
  const gyroDir = s.start + s.heading; // where the gyro says the robot points
  const [hx, hy] = at(gyroDir, LINE_PX);
  const [zx, zy] = at(s.start, LINE_PX + 18);
  const laps = Math.floor(Math.abs(s.heading) / 360);
  const midArc = s.start + Math.max(-359, Math.min(359, s.heading)) / 2;
  const [lx, ly] = at(midArc, ARC_PX + 30);
  const [ax, ay] = at(gyroDir, ARC_PX - 8);
  const headMax = Math.max(90, ...s.headings.map(Math.abs)) * 1.15;
  const driftGap = Math.abs(s.heading - (s.angle - s.start));

  // compass in the corner: N is always up, whatever the heading says
  const compass = (
    <g transform="translate(610 66)" className="gyroSim__compass">
      <circle r="36" />
      <path d="M 0 -28 L 6 0 L 0 -6 L -6 0 Z" className="gyroSim__compassN" />
      <text y="-40" textAnchor="middle" className="sim__small">N</text>
      <text y="56" textAnchor="middle" className="sim__tiny">Not a compass:</text>
      <text y="68" textAnchor="middle" className="sim__tiny">heading starts at 0</text>
      <text y="80" textAnchor="middle" className="sim__tiny">whichever way it faces</text>
    </g>
  );

  return (
    <figure className="sim gyroSim">
      <div className="sim__stage">
        <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="sim__svg" role="img"
             aria-label={label || 'The Nano robot seen from above, turning in place. A dashed line shows the way it faced at the start, marked 0 degrees. As it turns, the gyro measures how fast it is turning, and those little amounts add up into the heading, drawn as an arc from the 0 line to an arrow.'}>
          <rect x="0" y="0" width={VIEW.w} height={VIEW.h} className="shapeSim__floor" />
          <circle cx={CX} cy={CY} r={LINE_PX} className="gyroSim__ring" />
          {[0, 90, 180, 270].map((d) => {
            const [x0, y0] = at(s.start + d, LINE_PX - 6);
            const [x1, y1] = at(s.start + d, LINE_PX + 6);
            return <line key={d} x1={x0} y1={y0} x2={x1} y2={y1} className="gyroSim__tick" />;
          })}
          {/* 0° line: the way the robot faced when the heading was 0 */}
          <line x1={CX} y1={CY} x2={at(s.start, LINE_PX)[0]} y2={at(s.start, LINE_PX)[1]} className="gyroSim__zeroLine" />
          <text x={zx} y={zy + 5} textAnchor="middle" className="gyroSim__zeroText">0°</text>

          {/* full laps as rings, then the arc for the rest */}
          {Array.from({length: Math.min(laps, 3)}, (_, k) => (
            <circle key={k} cx={CX} cy={CY} r={ARC_PX + 9 * (k + 1)} className="gyroSim__lap" />
          ))}
          <path d={arcPath(s.start, s.heading - Math.sign(s.heading) * laps * 360, ARC_PX)}
                className={s.heading >= 0 ? 'gyroSim__arc' : 'gyroSim__arc gyroSim__arc--right'} />

          <g transform={`translate(${CX} ${CY}) rotate(${-s.angle})`}>
            <XrpNanoTop size={ROBOT_PX} />
          </g>

          {/* where the gyro says it points */}
          <line x1={ax} y1={ay} x2={hx} y2={hy} className="gyroSim__headLine" markerEnd="url(#gyroArrow)" />
          <defs>
            <marker id="gyroArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#d1182c" />
            </marker>
          </defs>
          {Math.abs(s.heading) >= 8 && (
            <g transform={`translate(${lx} ${ly})`}>
              <rect x="-30" y="-13" width="60" height="24" rx="12" className="gyroSim__tag" />
              <text y="5" textAnchor="middle" className="gyroSim__tagText">{signed(s.heading)}°</text>
            </g>
          )}
          {compass}
          <text x="18" y="28" className="sim__label">
            {turning ? 'Turning: the gyro feels it and adds it up' : 'Hold Left or Right, or pick a turn below'}
          </text>
          <text x="18" y={VIEW.h - 14} className="sim__tiny">
            Left (counterclockwise) counts up, right counts down.
          </text>
          {drift && driftGap >= 2 && (
            <text x={VIEW.w - 18} y={VIEW.h - 14} className="sim__tiny" textAnchor="end">
              Drift: the arrow is {fmt(driftGap)}° off from where the robot really points.
            </text>
          )}
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash">
          <div className="sim__dashTitle">Gyro: how fast it's turning</div>
          <div className="sim__dashValue">
            <span className={'sim__dashNum' + (s.rate !== 0 ? ' is-hot' : '')}>{signed(s.rate)}</span>
            <span className="sim__dashUnit">° per second</span>
          </div>
          <Spark values={s.rates} lo={-200} hi={200} kind="bars" />
          <div className="gyroSim__chips" aria-label="The last few amounts added to the heading">
            {s.chips.length === 0
              ? <span className="gyroSim__chipNone">Each check adds a little to the heading</span>
              : s.chips.map((c, k) => (
                <span key={k} className={'gyroSim__chip' + (c < 0 ? ' is-right' : '')}>{signed(c, 1)}°</span>
              ))}
          </div>
          <div className="sim__dashTitle gyroSim__second">Heading: all added up</div>
          <div className="sim__dashValue">
            <span className="sim__dashNum">{fmt(s.heading)}</span>
            <span className="sim__dashUnit">° since the start</span>
          </div>
          <Spark values={s.headings} lo={-headMax} hi={headMax} kind="line" />
        </div>
        <div className="sim__controls">
          <div className="sim__buttons">
            <button type="button" className={'sim__btn' + (s.hold > 0 ? ' is-active' : '')} {...holdProps(1)}>⟲ Hold to turn left</button>
            <button type="button" className={'sim__btn' + (s.hold < 0 ? ' is-active' : '')} {...holdProps(-1)}>Hold to turn right ⟳</button>
          </div>
          <div className="sim__buttons">
            <button type="button" className="sim__btn" onClick={() => turnBy(90)}>▶ Left 90°</button>
            <button type="button" className="sim__btn" onClick={() => turnBy(-90)}>▶ Right 90°</button>
            <button type="button" className="sim__btn" onClick={() => turnBy(180)}>▶ Turn around</button>
            <button type="button" className="sim__btn" onClick={() => turnBy(360)}>▶ Full circle</button>
          </div>
          <label className="sim__slider">Turn speed: {speed}° per second
            <input type="range" min="30" max="180" step="15" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
          </label>
          <div className="sim__buttons">
            <button type="button" className="sim__btn sim__btn--quiet" onClick={resetHeading}>Reset heading to 0</button>
            <button type="button" className="sim__btn sim__btn--quiet" onClick={newWay}>Start facing a new way</button>
          </div>
          {offerDrift && (
            <label className="gyroSim__check">
              <input type="checkbox" checked={drift} onChange={(e) => setDrift(e.target.checked)} />
              {' '}Show drift (a real gyro reads a tiny turn even when the robot is still)
            </label>
          )}
        </div>
      </div>
    </figure>
  );
}

export default GyroHeadingSim;
