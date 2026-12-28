import { useEffect, useRef } from 'react';
import logos from './logos.json';

const average = logos.reduce((n, l) => n + l.radius, 0) / logos.length;

function easeOut(x) {
  let lo = 0,
    hi = 1,
    t = x;
  for (let i = 0; i < 18; i++) {
    t = (lo + hi) / 2;
    const v = 3 * (1 - t) * (1 - t) * t * 0.33 + 3 * (1 - t) * t * t * 0.68 + t * t * t;
    if (v < x) lo = t;
    else hi = t;
  }
  return 1 - Math.pow(1 - t, 3);
}

export default function App({ onSignUp }) {
  const section = useRef(null),
    tiles = useRef([]);
  useEffect(() => {
    let frame,
      last = performance.now(),
      v = 0;
    const progress = () => {
      const r = section.current.getBoundingClientRect();
      return Math.max(0, Math.min(1, (innerHeight - r.top) / (r.height + innerHeight / 2)));
    };
    let p = progress();
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      const target = progress();
      for (let i = 0; i < 8; i++) {
        const h = dt / 8;
        v += (((target - p) * 150 - v * 20) / 0.1) * h;
        p += v * h;
      }
      const e = easeOut(p);
      logos.forEach((l, i) => {
        if (!tiles.current[i]) return;
        const move = ((50 * l.radius) / average) * (-2 + 2.5 * e);
        tiles.current[i].style.transform = `translateY(${move}px) rotate(${-l.angle}deg)`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <main>
      <section className="start-building" ref={section} aria-labelledby="cta-heading">
        <div className="composition">
          {logos.map((l, i) => (
            <div className="orbit" key={i} aria-hidden="true">
              <div className="arm" style={{ paddingBottom: l.radius, rotate: `${l.angle}deg` }}>
                <div
                  className="tile"
                  ref={(el) => (tiles.current[i] = el)}
                  style={{ background: l.bg, color: l.color }}
                  dangerouslySetInnerHTML={{ __html: l.svg }}
                />
              </div>
            </div>
          ))}
          <div className="card">
            <div className="copy">
              <h1 id="cta-heading">Start building with mygit</h1>
              <p>Run <code>mygit push</code> — byte-compatible Git, zero friction.</p>
            </div>
            <a
              className="deploy"
              href="#signup"
              onClick={(e) => {
                if (onSignUp) {
                  e.preventDefault();
                  onSignUp();
                }
              }}
            >
              <span className="wipe" />
              <span className="label">Launch your workspace</span>
              <svg width="10" height="20" viewBox="0 0 10 20" fill="currentColor" aria-hidden="true">
                {[
                  [6, 9],
                  [4, 7],
                  [2, 5],
                  [4, 11],
                  [2, 13],
                ].map(([x, y]) => (
                  <rect key={x + ',' + y} x={x} y={y} width="2" height="2" />
                ))}
              </svg>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
