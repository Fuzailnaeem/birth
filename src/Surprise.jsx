import { useMemo, useState, useEffect } from "react";

// ── Photos (paths relative to this file; if it's in src/components use "../assets/") ──
import p1 from "./assets/1 (1).jpg";
import p2 from "./assets/1 (2).jpg";
import p3 from "./assets/1 (3).jpg";
import p4 from "./assets/1 (4).jpg";
import p5 from "./assets/1 (5).jpg";
import p6 from "./assets/1 (6).jpg";
import p7 from "./assets/1 (7).jpg";
import p8 from "./assets/1 (8).jpg";
import p9 from "./assets/1 (9).jpg";
import p10 from "./assets/1 (10).jpg";
import p11 from "./assets/1 (11).jpg";
import p12 from "./assets/1 (12).jpg";
import p13 from "./assets/1 (1).png";
import p14 from "./assets/1 (2).png";
import p15 from "./assets/1 (3).png";
import p16 from "./assets/1 (4).png";

const PHOTOS = [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16];

// ── Mosaic settings ──
const COLS = 17;          // more columns = smaller photos, smoother heart edge
const SPAN = 2.7;         // width of the grid in "heart units"
const SCALE = 36;         // heart units -> % of the square stage
const CELL = SPAN / COLS;

// ── Build animation settings ──
const STEP = 48;          // ms between one photo and the next (bigger = slower build)
const FLIGHT = 350;       // ms each photo takes to fly in and land

// Heart equation: (x² + y² − 1)³ − x²y³ < 0  means "inside the heart"
const insideHeart = (x, y) =>
  Math.pow(x * x + y * y - 1, 3) - x * x * Math.pow(y, 3) < 0;

function buildTiles() {
  const rows = Math.ceil(2.6 / CELL);
  const raw = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = -SPAN / 2 + (c + 0.5) * CELL;
      const y = 1.4 - (r + 0.5) * CELL;
      if (!insideHeart(x, y)) continue;
      // keep the middle free for the F ♥ M text
      if (Math.abs(x) < 0.5 && Math.abs(y - 0.15) < 0.22) continue;

      // Angle measured from the bottom tip: 0 at the tip, π at the top dip.
      // Left and right sides get the same value, so the heart grows up
      // from the tip on both sides together and closes at the top.
      const a = Math.atan2(Math.abs(x), -(y - 0.3));

      raw.push({ r, c, x, y, order: Math.round(a * 1e4) / 1e4 });
    }
  }

  raw.sort((p, q) => p.order - q.order || p.x - q.x);

  return raw.map((t, i) => {
    // each photo flies in from a different direction (golden-angle spread)
    const dir = i * 2.399;
    return {
      key: `${t.r}-${t.c}`,
      src: PHOTOS[(t.r * 5 + t.c * 3) % PHOTOS.length], // neighbours never match
      left: 50 + t.x * SCALE,
      top: 50 - (t.y - 0.15) * SCALE,
      rot: (((t.r * 7 + t.c * 13) % 7) - 3) * 1.1,
      delay: i * STEP,
      fx: `${(Math.cos(dir) * 85).toFixed(1)}cqw`,
      fy: `${(Math.sin(dir) * 85).toFixed(1)}cqw`,
      spin: `${(i % 2 ? 1 : -1) * (90 + ((i * 37) % 180))}deg`,
    };
  });
}

// Little hearts drifting up in the background
const FLOATERS = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 37 + 8) % 100,
  size: 14 + ((i * 11) % 22),
  dur: 9 + ((i * 5) % 8),
  delay: -((i * 3) % 12),
}));

export default function Surprise() {
  const tiles = useMemo(buildTiles, []);
  const [active, setActive] = useState(null);
  const [run, setRun] = useState(0);        // changes on replay -> rebuilds the heart
  const [built, setBuilt] = useState(false); // true once the last photo has landed

  // Reveal the F ♥ M text after the last photo lands
  useEffect(() => {
    setBuilt(false);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setBuilt(true);
      return;
    }
    const total = (tiles.length - 1) * STEP + FLIGHT + 200;
    const id = setTimeout(() => setBuilt(true), total);
    return () => clearTimeout(id);
  }, [run, tiles.length]);

  // Close the big photo with the Escape key
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setActive(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="sp-page">
      <style>{css}</style>

      {FLOATERS.map((f, i) => (
        <span
          key={i}
          className="sp-floater"
          style={{
            left: `${f.left}%`,
            fontSize: f.size,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
          }}
        >
          ♥
        </span>
      ))}

      <div className="sp-heart" key={run}>
        <div className="sp-glow" />

        {tiles.map((t) => (
          <button
            key={t.key}
            className="sp-tile"
            onClick={() => setActive(t.src)}
            style={{
              left: `${t.left}%`,
              top: `${t.top}%`,
              "--rot": `${t.rot}deg`,
              "--delay": `${t.delay}ms`,
              "--fx": t.fx,
              "--fy": t.fy,
              "--spin": t.spin,
            }}
            aria-label="Open photo"
          >
            <img src={t.src} alt="" loading="lazy" />
          </button>
        ))}

        <div className={`sp-center${built ? " is-on" : ""}`} aria-label="F loves M">
          <span className="sp-letter">F</span>
          <span className="sp-love">♥</span>
          <span className="sp-letter">M</span>
        </div>
      </div>

      <p className={`sp-caption${built ? " is-on" : ""}`}>Happy Birthday 🎉</p>

      <button
        className={`sp-replay${built ? " is-on" : ""}`}
        onClick={() => setRun((n) => n + 1)}
        disabled={!built}
      >
        Replay ↻
      </button>

      {active && (
        <div className="sp-lightbox" onClick={() => setActive(null)}>
          <img src={active} alt="" />
        </div>
      )}
    </div>
  );
}

const css = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,700&family=Nunito:wght@600&display=swap");

.sp-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.5rem;
  box-sizing: border-box;
  background: radial-gradient(circle at 50% 42%, #4a1230 0%, #2a0a1c 55%, #170510 100%);
  color: #ffe3e8;
  overflow: hidden;
}

/* background hearts */
.sp-floater {
  position: absolute;
  bottom: -40px;
  color: rgba(255, 90, 120, 0.22);
  animation: sp-rise linear infinite;
  pointer-events: none;
}
@keyframes sp-rise {
  to { transform: translateY(-115vh) rotate(25deg); opacity: 0; }
}

/* square stage that scales with the screen */
.sp-heart {
  position: relative;
  width: min(98vw, 86vh);
  aspect-ratio: 1 / 1;
  container-type: inline-size;
  z-index: 1;
}

/* soft pink light behind the heart */
.sp-glow {
  position: absolute;
  inset: 12% 6% 6% 6%;
  background: radial-gradient(circle, rgba(255, 77, 109, 0.35), transparent 65%);
  filter: blur(4cqw);
}

/* each photo flies in from outside, spinning, and lands in its spot */
.sp-tile {
  position: absolute;
  width: 6.2cqw;
  height: 6.2cqw;
  padding: 0;
  border: 0.35cqw solid #fff3f5;
  border-radius: 12%;
  overflow: hidden;
  background: #000;
  cursor: pointer;
  box-shadow: 0 0.4cqw 1cqw rgba(0, 0, 0, 0.5);
  transform: translate(-50%, -50%) rotate(var(--rot)) scale(0);
  opacity: 0;
  animation: sp-fly ${FLIGHT}ms cubic-bezier(0.22, 1, 0.36, 1) var(--delay) forwards;
  /* hover uses the separate "scale" property so it still works after the animation */
  transition: scale 220ms ease;
}
.sp-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.sp-tile:hover,
.sp-tile:focus-visible {
  scale: 3;
  z-index: 20;
  outline: none;
}
@keyframes sp-fly {
  0% {
    transform: translate(calc(-50% + var(--fx)), calc(-50% + var(--fy))) rotate(var(--spin)) scale(0.4);
    opacity: 0;
  }
  25% { opacity: 1; }
  85% {
    box-shadow: 0 0 2.4cqw 0.6cqw rgba(255, 120, 170, 0.95);
  }
  100% {
    transform: translate(-50%, -50%) rotate(var(--rot)) scale(1);
    opacity: 1;
    box-shadow: 0 0.4cqw 1cqw rgba(0, 0, 0, 0.5);
  }
}

/* centre monogram: appears after the last photo lands */
.sp-center {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) scale(0.7);
  display: flex;
  align-items: center;
  gap: 1.6cqw;
  z-index: 5;
  pointer-events: none;
  opacity: 0;
  transition: opacity 900ms ease, transform 900ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sp-center.is-on {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}
.sp-letter {
  font-family: "Cormorant Garamond", Georgia, serif;
  font-style: italic;
  font-weight: 700;
  font-size: 13cqw;
  line-height: 1;
  color: #fff0f3;
  text-shadow: 0 0 2cqw #ff2f5a, 0 0 5cqw rgba(255, 60, 100, 0.8);
}
.sp-love {
  font-size: 8cqw;
  line-height: 1;
  color: #ff4d6d;
  text-shadow: 0 0 3cqw rgba(255, 77, 109, 0.9);
}
.sp-center.is-on .sp-love {
  animation: sp-beat 1.4s ease-in-out 0.6s infinite;
}
@keyframes sp-beat {
  0%, 100% { transform: scale(1); }
  15%      { transform: scale(1.3); }
  30%      { transform: scale(1); }
  45%      { transform: scale(1.18); }
}

.sp-caption {
  position: relative;
  z-index: 1;
  margin: 0;
  font-family: "Nunito", system-ui, sans-serif;
  font-weight: 600;
  font-size: clamp(1rem, 2.4vw, 1.4rem);
  color: #f3c9d1;
  opacity: 0;
  transition: opacity 900ms ease 300ms;
}
.sp-caption.is-on { opacity: 1; }

.sp-replay {
  position: relative;
  z-index: 1;
  padding: 6px 18px;
  border-radius: 999px;
  border: 1.5px solid rgba(255, 120, 160, 0.6);
  background: rgba(0, 0, 0, 0.35);
  color: #ffb3c8;
  font-family: "Nunito", system-ui, sans-serif;
  font-size: 0.95rem;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 600ms ease 900ms;
}
.sp-replay.is-on {
  opacity: 1;
  pointer-events: auto;
}
.sp-replay:focus-visible {
  outline: 2px solid #ff8fb1;
  outline-offset: 3px;
}

/* click-to-enlarge */
.sp-lightbox {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  background: rgba(10, 2, 8, 0.88);
  cursor: zoom-out;
}
.sp-lightbox img {
  max-width: 92vw;
  max-height: 88vh;
  border-radius: 16px;
  border: 6px solid #fff3f5;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
}

@media (prefers-reduced-motion: reduce) {
  .sp-tile { animation-duration: 1ms; animation-delay: 0s; }
  .sp-center, .sp-caption, .sp-replay { transition-duration: 1ms; transition-delay: 0s; }
  .sp-love, .sp-floater { animation: none !important; }
}
`;
