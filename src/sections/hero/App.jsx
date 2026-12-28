import { useEffect, useRef, useState } from 'react';
import lottie from 'lottie-web';
import heroAnimationData from './hero.json';

const useCases = [
  'mygit push',
  'distributed Git',
  'AI code reviews',
  'live whiteboards',
  'WebRTC calls',
  'instant Pages',
];
const symbols = ['{', '}', '[', ']', '=', '@', ';', ':', '<', '>', '/', '\\', '|', '*', '&', '%'];

function easeIn(x) {
  let low = 0,
    high = 1,
    t = x;
  for (let i = 0; i < 14; i++) {
    t = (low + high) / 2;
    const bx = 3 * (1 - t) * (1 - t) * t * 0.42 + 3 * (1 - t) * t * t + t * t * t;
    if (bx < x) low = t;
    else high = t;
  }
  return 3 * (1 - t) * t * t + t * t * t;
}

function CyclingWord() {
  const [word, setWord] = useState('');
  useEffect(() => {
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = (now - start) / 1000,
        cycle = Math.floor(elapsed / 3),
        phase = elapsed % 3;
      const progress = phase < 1 ? easeIn(phase) : phase < 1.5 ? 1 : phase < 2.5 ? easeIn(2.5 - phase) : 0;
      const count = Math.round(60 * progress),
        target = useCases[cycle % useCases.length];
      setWord(count ? (count >= target.length ? target : target.slice(0, count) + symbols[count % symbols.length]) : '');
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="word-line">
      <span className="word">{word}</span>
      <div className="cursor">
        <div />
      </div>
    </div>
  );
}

function Infrastructure() {
  const container = useRef(null);
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animation = lottie.loadAnimation({
      container: container.current,
      renderer: 'svg',
      loop: false,
      autoplay: !reduced,
      animationData: heroAnimationData,
    });
    animation.setSpeed(0.5);
    return () => animation.destroy();
  }, []);
  return (
    <div className="infrastructure" aria-label="Animated production infrastructure diagram">
      <div className="grid-top">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} />
        ))}
      </div>
      <div className="grid-middle">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} />
        ))}
      </div>
      <div className="dashboard-outline" />
      <div className="grid-bottom">
        <div className="left-cells">
          <div />
          <div />
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} />
        ))}
      </div>
      <div ref={container} className="vector-animation" />
    </div>
  );
}

function Arrow() {
  return (
    <svg width="10" height="20" viewBox="0 0 10 20" fill="currentColor" aria-hidden="true">
      {[
        [6, 9],
        [4, 7],
        [2, 5],
        [4, 11],
        [2, 13],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="2" height="2" />
      ))}
    </svg>
  );
}

export default function App({ onSignUp, onSignIn }) {
  return (
    <main>
      <section className="hero" aria-label="mygit distributed Git platform">
        <div className="hero-copy">
          <div className="copy-stack">
            <div className="intro">
              <h1>
                Your fastest path to production for
                <CyclingWord />
              </h1>
              <p>
                Ship with <code>mygit push</code> — byte-compatible Git repositories, AI code reviews, collaborative whiteboards, and WebRTC engineering calls in one high-speed workspace.
              </p>
            </div>
            <div className="actions">
              <a
                className="button primary"
                href="#signup"
                onClick={(e) => {
                  if (onSignUp) {
                    e.preventDefault();
                    onSignUp();
                  }
                }}
              >
                <span>Start for free</span>
                <Arrow />
              </a>
              <a
                className="button secondary"
                href="#login"
                onClick={(e) => {
                  if (onSignIn) {
                    e.preventDefault();
                    onSignIn();
                  }
                }}
              >
                <span>Sign in</span>
              </a>
            </div>
          </div>
        </div>
        <Infrastructure />
      </section>
    </main>
  );
}
