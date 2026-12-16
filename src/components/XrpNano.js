import React from 'react';

/**
 * XrpNanoTop — the XRP Nano seen from above, drawn from the build photos in
 * Lesson 1-1: a teal frame with two arms reaching forward to the caster pods,
 * the wheels in wells at the back, the white top cover with its two wire
 * loops, the rangefinder's two "eyes" on the front, and the red button.
 *
 * Faces +x. Units are the robot's width (size), so the drawing is scaled to
 * size px. The origin is the middle of the axle between the wheels, because
 * that's the point the robot turns about. The back edge is BACK * size behind
 * it and the front of the caster pods FRONT * size ahead.
 */
export const NANO_AXLE = 0.22; // axle sits this far behind the body's centre, as a share of its width
export const NANO_BACK = -(0.5 - NANO_AXLE);
export const NANO_FRONT = 0.5 + NANO_AXLE;

const TEAL = '#38b6d4';
const TEAL_EDGE = '#1d86a3';
const INSIDE = '#2c343b';
const WIRES = ['#1b1b1b', '#e53935', '#fbc02d', '#43a047', '#1e63d6', '#f5f5f5'];

function Wheel({side}) {
  const y0 = side > 0 ? 0.335 : -0.415;
  const treads = [];
  for (let k = 1; k < 9; k += 1) {
    const x = -0.135 + (0.27 * k) / 9;
    treads.push(<line key={k} x1={x} x2={x} y1={y0 + 0.006} y2={y0 + 0.074} stroke="#5a6168" strokeWidth="0.008" />);
  }
  return (
    <g>
      <rect x="-0.135" y={y0} width="0.27" height="0.08" rx="0.03" fill="#22262a" />
      {treads}
      {/* white hub edge, inboard */}
      <rect x="-0.1" y={side > 0 ? y0 - 0.014 : y0 + 0.08} width="0.2" height="0.014" rx="0.006" fill="#eef0f2" />
      {/* gold gearbox inboard of the wheel */}
      <rect x="-0.06" y={side > 0 ? 0.255 : -0.32} width="0.11" height="0.065" rx="0.01" fill="#c9a046" stroke="#8f6f22" strokeWidth="0.008" />
    </g>
  );
}

// A bundle of wires seen from above: from a connector on the cover to a motor.
function WireLoop({side}) {
  const s = side;
  return (
    <g fill="none" strokeLinecap="round">
      {WIRES.map((c, k) => {
        const o = (k - 2.5) * 0.013;
        return (
          <path key={c}
                d={`M -0.02 ${s * (0.05 + o * 0.6)} C -0.2 ${s * (0.02 + o)}, -0.34 ${s * (0.2 + o)}, -0.04 ${s * (0.27 + o * 0.3)}`}
                stroke={c} strokeWidth="0.011" />
        );
      })}
    </g>
  );
}

export function XrpNanoTop({size}) {
  return (
    <g transform={`scale(${size}) translate(${NANO_AXLE} 0)`}>
      {/* the frame, body centred at 0,0 here: back half with the wheel wells, arms forward to the pods */}
      <g fill={TEAL} stroke={TEAL_EDGE} strokeWidth="0.018">
        <rect x="0.04" y="0.34" width="0.4" height="0.16" rx="0.05" />
        <rect x="0.04" y="-0.5" width="0.4" height="0.16" rx="0.05" />
        <rect x="-0.5" y="-0.5" width="0.64" height="1" rx="0.07" />
        <circle cx="0.41" cy="0.41" r="0.09" />
        <circle cx="0.41" cy="-0.41" r="0.09" />
      </g>
      <circle cx="0.41" cy="0.41" r="0.025" fill={INSIDE} />
      <circle cx="0.41" cy="-0.41" r="0.025" fill={INSIDE} />

      {/* openings in the frame: two wheel wells and the middle bay */}
      <g fill={INSIDE}>
        <rect x="-0.44" y="0.29" width="0.48" height="0.155" rx="0.03" />
        <rect x="-0.44" y="-0.445" width="0.48" height="0.155" rx="0.03" />
        <rect x="-0.44" y="-0.25" width="0.5" height="0.5" rx="0.03" />
      </g>
      {/* the controller board peeking out of the bay */}
      <rect x="-0.42" y="-0.23" width="0.12" height="0.46" rx="0.02" fill="#6b2d8c" />

      {/* wheels, centred on the axle */}
      <g transform={`translate(${-NANO_AXLE} 0)`}>
        <Wheel side={1} />
        <Wheel side={-1} />
      </g>

      {/* white top cover, with a notch at the back where the wires come out */}
      <path d="M -0.36 -0.2 L 0.08 -0.2 L 0.08 0.2 L -0.36 0.2 L -0.36 0.1 L -0.22 0.1 L -0.22 -0.1 L -0.36 -0.1 Z"
            fill="#f4f2ec" stroke="#cbc6ba" strokeWidth="0.014" strokeLinejoin="round" />
      <rect x="-0.27" y="-0.085" width="0.05" height="0.07" rx="0.008" fill="#e8e1cf" stroke="#b8ae96" strokeWidth="0.008" />
      <rect x="-0.27" y="0.015" width="0.05" height="0.07" rx="0.008" fill="#e8e1cf" stroke="#b8ae96" strokeWidth="0.008" />
      <g transform="translate(-0.25 0)">
        <WireLoop side={-1} />
        <WireLoop side={1} />
      </g>

      {/* rangefinder: blue board and two silver eyes, facing forward */}
      <rect x="0.075" y="-0.235" width="0.045" height="0.47" rx="0.01" fill="#1f4fa0" />
      {[-0.11, 0.11].map((cy) => (
        <g key={cy}>
          <rect x="0.12" y={cy - 0.075} width="0.12" height="0.15" rx="0.02" fill="#c7cdd2" stroke="#7d868d" strokeWidth="0.012" />
          <rect x="0.12" y={cy - 0.075} width="0.12" height="0.04" rx="0.015" fill="#eef1f3" opacity="0.8" />
          <rect x="0.215" y={cy - 0.06} width="0.025" height="0.12" rx="0.008" fill="#3b4147" />
        </g>
      ))}

      {/* red button, front right */}
      <rect x="-0.035" y="0.255" width="0.07" height="0.07" rx="0.012" fill={INSIDE} />
      <circle cx="0" cy="0.29" r="0.026" fill="#d62828" stroke="#8e1515" strokeWidth="0.008" />
    </g>
  );
}
