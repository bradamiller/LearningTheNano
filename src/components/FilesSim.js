import React from 'react';

/**
 * <FilesSim />, Lesson 1-3: why your files seem to disappear.
 *
 * Two switches: signed in to Google or not, and which robot is connected. The
 * XRPCode file list on the right shows the one place it is looking at, and the
 * picture on the left shows where each program really is. File names are made up.
 */

const ROBOTS = {
  A: {name: 'Robot A', files: ['First Program.blocks', 'blink.blocks']},
  B: {name: 'Robot B', files: ['square.blocks']},
};
const DRIVE = ['race.blocks', 'my maze.blocks'];

function Place({x, title, files, on, off}) {
  return (
    <g opacity={off ? 0.4 : 1}>
      <rect x={x} y="44" width="200" height="126" rx="12" fill="#ffffff" stroke={on ? '#10b981' : '#c3c9cf'} strokeWidth={on ? 5 : 2} />
      <text x={x + 100} y="72" textAnchor="middle" className="sim__label">{title}</text>
      {files.map((f, i) => (
        <g key={f}>
          <rect x={x + 14} y={86 + i * 36} width="172" height="28" rx="6" fill="#eef3f8" />
          <text x={x + 100} y={105 + i * 36} textAnchor="middle" className="sim__small">{f}</text>
        </g>
      ))}
    </g>
  );
}

export default function FilesSim() {
  const [signedIn, setSignedIn] = React.useState(false);
  const [robot, setRobot] = React.useState('A');
  const looking = signedIn ? 'drive' : robot;
  const files = signedIn ? DRIVE : robot ? ROBOTS[robot].files : [];
  const pick = (on) => 'sim__btn sim__btn--quiet' + (on ? ' is-active' : '');

  return (
    <figure className="sim filesSim">
      <div className="sim__stage">
        <svg viewBox="0 0 680 186" className="sim__svg" role="img"
             aria-label="Three places that hold programs: Robot A, Robot B and Google Drive, each with its own files. A green outline marks the one place the XRPCode file list is showing: Google Drive when you are signed in, otherwise the robot you are connected to.">
          <rect x="0" y="0" width="680" height="186" className="sim__bg" />
          <text x="20" y="28" className="sim__small">Green outline: where XRPCode is looking</text>
          <Place x={20} title="Robot A" files={ROBOTS.A.files} on={looking === 'A'} off={robot !== 'A'} />
          <Place x={240} title="Robot B" files={ROBOTS.B.files} on={looking === 'B'} off={robot !== 'B'} />
          <Place x={460} title="Google Drive" files={DRIVE} on={signedIn} />
        </svg>
      </div>
      <div className="sim__panel">
        <div className="sim__dash" aria-live="polite">
          <div className="sim__dashTitle">XRPCode file list</div>
          <ul className="filesSim__list">
            {files.map((f) => <li key={f}>{f}</li>)}
            {!files.length && <li className="is-empty">No files to show</li>}
          </ul>
        </div>
        <div className="sim__controls">
          <div className="sim__slider">Google
            <div className="sim__buttons">
              <button type="button" className={pick(!signedIn)} aria-pressed={!signedIn} onClick={() => setSignedIn(false)}>Signed out</button>
              <button type="button" className={pick(signedIn)} aria-pressed={signedIn} onClick={() => setSignedIn(true)}>Signed in</button>
            </div>
          </div>
          <div className="sim__slider">Connected to
            <div className="sim__buttons">
              <button type="button" className={pick(robot === 'A')} aria-pressed={robot === 'A'} onClick={() => setRobot('A')}>Robot A</button>
              <button type="button" className={pick(robot === 'B')} aria-pressed={robot === 'B'} onClick={() => setRobot('B')}>Robot B</button>
              <button type="button" className={pick(robot === null)} aria-pressed={robot === null} onClick={() => setRobot(null)}>No robot</button>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
