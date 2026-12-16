import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {registerXrpBlocks} from './xrpBlocks';
import PROGRAMS from './blockPrograms';

/**
 * BlocklyView — draws a real XRPCode block program in the lesson, with its
 * numbers filled in, using Blockly itself (vendored in static/vendor/blockly/)
 * and XRPCode's own block definitions (src/components/xrpBlocks.js). It is a
 * picture: students can't drag the blocks. Programs live in
 * src/components/blockPrograms.js, by name.
 *
 * Usage:
 *   <BlocklyView program="range-dashboard" caption="..." />
 *
 * Until the scripts load (and in the printed page) the caption and the alt
 * text stand in for the picture.
 */

let loading = null;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(s);
  });
}
function ensureBlockly(base) {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.Blockly && window.Blockly.libraryBlocks) return Promise.resolve(window.Blockly);
  if (!loading) {
    loading = loadScript(`${base}blockly_compressed.js`)
      .then(() => loadScript(`${base}blocks_compressed.js`))
      .then(() => loadScript(`${base}msg/en.js`))
      .then(() => window.Blockly);
  }
  return loading;
}

const PAD = 14;

export default function BlocklyView({program, caption, alt}) {
  const base = useBaseUrl('/vendor/blockly/');
  const host = React.useRef(null);
  const [failed, setFailed] = React.useState(false);
  const [size, setSize] = React.useState(null);
  const xml = PROGRAMS[program];
  const altText = alt || (xml ? `Block program: ${program}` : `Missing block program ${program}`);

  // Blockly measures text as it draws, so it can't draw inside something
  // hidden (a TeacherNote while teacher mode is off). Wait until the picture
  // is laid out and near the screen, then draw it once.
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const el = host.current;
    if (!el || visible) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting && el.getClientRects().length > 0)) {
        setVisible(true);
        io.disconnect();
      }
    }, {rootMargin: '400px 0px'});
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  React.useEffect(() => {
    if (!xml || !host.current || !visible) return undefined;
    let ws = null;
    let cancelled = false;
    ensureBlockly(base)
      .then((B) => {
        if (cancelled || !host.current) return;
        const theme = registerXrpBlocks(B);
        ws = B.inject(host.current, {
          readOnly: true,
          theme,
          renderer: 'geras',
          media: `${base}media/`,
          sounds: false,
          trashcan: false,
          scrollbars: false,
          move: {scrollbars: false, drag: false, wheel: false},
          zoom: {controls: false, wheel: false, pinch: false, startScale: 1},
        });
        B.Xml.domToWorkspace(B.utils.xml.textToDom(xml), ws);
        // Blockly draws blocks on the next frame, so wait for that before
        // measuring them.
        const rm = B.renderManagement;
        return (rm && rm.finishQueuedRenders ? rm.finishQueuedRenders() : Promise.resolve()).then(() => {
          if (cancelled || !host.current) return;
          // A function definition and the main program: stack them in a column,
          // in the order the XML gives (read-only blocks can't use cleanUp()).
          const tops = ws.getTopBlocks(true);
          if (tops.length > 1) {
            let y = 0;
            tops.forEach((b) => {
              const r = b.getBoundingRectangle();
              b.moveBy(-r.left, y - r.top);
              y = b.getBoundingRectangle().bottom + 28;
            });
          }
          const bb = ws.getBlocksBoundingBox();
          const w = Math.ceil(bb.right - bb.left) + 2 * PAD;
          const h = Math.ceil(bb.bottom - bb.top) + 2 * PAD;
          host.current.style.width = `${w}px`;
          host.current.style.height = `${h}px`;
          B.svgResize(ws);
          ws.translate(PAD - bb.left, PAD - bb.top);
          setSize({w, h});
        });
      })
      .catch((e) => {
        // eslint-disable-next-line no-console
        console.error('BlocklyView', program, e);
        setFailed(true);
      });
    return () => {
      cancelled = true;
      if (ws) ws.dispose();
    };
  }, [xml, base, program, visible]);

  return (
    <figure className="blockProgram blocklyView">
      <div className="blockShot blocklyView__card">
        <div className="blocklyView__scroll">
          <div
            ref={host}
            className="blocklyView__host"
            role="img"
            aria-label={altText}
            style={size ? {width: size.w, height: size.h} : {width: 640, height: 120}}
          />
        </div>
        {(failed || !xml) && <p className="blocklyView__fallback">{altText}</p>}
      </div>
      {caption && <figcaption className="mediaCaption">{caption}</figcaption>}
    </figure>
  );
}
