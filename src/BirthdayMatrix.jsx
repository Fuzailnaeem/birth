import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/*  Yahan apni marzi se badlein                                        */
/* ------------------------------------------------------------------ */
const WORDS = ["1", "2", "3", "Happy", "Birthday", "to", "My Roohi"];
const RAIN_LETTERS = "HAPPYBIRTHDAYROOHI".split("");
const FONT = '"Segoe UI", Arial, sans-serif';
const PINKS = ["#ff8cc8", "#ff6eb4", "#ff9ed2", "#ffb3da", "#ff5aa8"];

const RAIN_FONT_SIZE = 22;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isDigit = (t) => /^\d$/.test(t);

/* Text ko offscreen canvas par likh kar uske pixels se points nikalta hai */
function buildTargets(text, w, h) {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const c = off.getContext("2d");

  c.font = `800 100px ${FONT}`;
  const measured = c.measureText(text).width;
  const fitWidth = (w * 0.9 * 100) / measured;
  const fitHeight = h * (isDigit(text) ? 0.78 : 0.42);
  const size = Math.min(fitWidth, fitHeight);

  // gap text ke size ke hisaab se: chota text = chhote aur kam gap wale points
  const gap = Math.max(3, Math.round(size / 38));

  c.font = `800 ${size}px ${FONT}`;
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, w / 2, h / 2 + size * 0.04);

  const data = c.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let y = 0; y < h; y += gap) {
    for (let x = 0; x < w; x += gap) {
      if (data[(y * w + x) * 4 + 3] > 128) {
        pts.push({
          x: x + (Math.random() - 0.5) * gap * 0.3,
          y: y + (Math.random() - 0.5) * gap * 0.3,
        });
      }
    }
  }
  return { pts, gap };
}
/* ---------------------- Sound (Web Audio, no files needed) ---------------------- */
function createAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain();
master.gain.value = 0.7;  master.connect(ctx.destination);

  const tone = (freq, { type = "sine", start = 0, dur = 0.5, vol = 0.2, attack = 0.01 } = {}) => {
    const t0 = ctx.currentTime + start;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  };

  const CHORDS = [
    [261.63, 329.63, 392.0], // C
    [196.0, 246.94, 293.66], // G
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
  ];
  const SPARKLE = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  let timers = [];

  const startAmbient = () => {
    let step = 0;
    const playChord = () => {
      CHORDS[step % CHORDS.length].forEach((f) =>
        tone(f, { type: "triangle", dur: 4.6, vol: 0.05, attack: 1.2 })
      );
      step++;
    };
    playChord();
    timers.push(setInterval(playChord, 4000));
    timers.push(
      setInterval(() => {
        const f = SPARKLE[Math.floor(Math.random() * SPARKLE.length)];
        tone(f, { dur: 1.2, vol: 0.025 });
      }, 600)
    );
  };

  const beep = (i) => {
    const f = [523.25, 659.25, 783.99][i] || 880;
    tone(f, { type: "square", dur: 0.25, vol: 0.06 });
    tone(f * 2, { dur: 0.4, vol: 0.05 });
  };

  const chime = () => {
    tone(880, { dur: 0.9, vol: 0.08 });
    tone(1318.5, { start: 0.08, dur: 0.9, vol: 0.06 });
  };

  const whoosh = () => {
    const len = ctx.sampleRate * 0.6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.Q.value = 1.2;
    filt.frequency.setValueAtTime(400, ctx.currentTime);
    filt.frequency.exponentialRampToValueAtTime(5000, ctx.currentTime + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start();
  };

  const birthday = () => {
    const G = 392, A = 440, B = 493.88, C = 523.25, D = 587.33,
          E = 659.25, F = 698.46, G2 = 783.99;
    const melody = [
      [G, 0.75], [G, 0.25], [A, 1], [G, 1], [C * 1, 1], [B, 2],
      [G, 0.75], [G, 0.25], [A, 1], [G, 1], [D, 1], [C, 2],
      [G, 0.75], [G, 0.25], [G2, 1], [E, 1], [C, 1], [B, 1], [A, 2],
      [F, 0.75], [F, 0.25], [E, 1], [C, 1], [D, 1], [C, 2],
    ];
    const beat = 0.45;
    let t = 0.2;
    melody.forEach(([f, b]) => {
      tone(f, { type: "triangle", start: t, dur: b * beat * 1.3, vol: 0.14 });
      t += b * beat;
    });
  };

  const stop = () => {
    timers.forEach(clearInterval);
    timers = [];
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
    setTimeout(() => ctx.close().catch(() => {}), 600);
  };

  return { ctx, startAmbient, beep, chime, whoosh, birthday, stop };
}
/* What the voice says for each word (spell it how it should sound) */
const SPEECH = ["One", "Two", "Three", "Happy", "Birthday", "to", "My Roohi"];

function speak(text, { rate = 0.9, pitch = 1.25 } = {}) {
  const synth = window.speechSynthesis;
  if (!synth) return;
  synth.cancel(); // stop the previous word so they don't queue up
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const v =
    voices.find((x) => /zira|samantha|google uk english female|female/i.test(x.name)) ||
    voices.find((x) => x.lang.startsWith("en"));
  if (v) u.voice = v;
  u.lang = "en-US";
  u.rate = rate;
  u.pitch = pitch;
  u.volume = 1;
  synth.speak(u);
}
export default function BirthdayMatrix({ onFinish }) {  const rainRef = useRef(null);
  const partRef = useRef(null);
  const audio = useRef(null);
  const sim = useRef({ particles: [], mode: "idle" });
  const runToken = useRef(0);
  const [phase, setPhase] = useState("idle"); // idle | running | done

  /* ---------------------- 1) Matrix rain ---------------------- */
  useEffect(() => {
    const canvas = rainRef.current;
    const ctx = canvas.getContext("2d");
    let columns = 0;
    let drops = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = Math.floor(canvas.width / RAIN_FONT_SIZE);
      drops = Array.from({ length: columns }, () => Math.random() * -50);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.09)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `bold ${RAIN_FONT_SIZE}px "Courier New", monospace`;
      ctx.textAlign = "center";

      for (let i = 0; i < columns; i++) {
        const ch = RAIN_LETTERS[Math.floor(Math.random() * RAIN_LETTERS.length)];
        const x = i * RAIN_FONT_SIZE + RAIN_FONT_SIZE / 2;
        const y = drops[i] * RAIN_FONT_SIZE;
        const s = Math.random();
        ctx.fillStyle = s > 0.85 ? "#ffd1ea" : s > 0.5 ? "#ff3fa4" : "#c2185b";
        ctx.shadowColor = "#ff2e9a";
        ctx.shadowBlur = 10;
        ctx.fillText(ch, x, y);
        ctx.shadowBlur = 0;
        if (y > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 1;
      }
    };

    const timer = setInterval(draw, 55);
    return () => {
      clearInterval(timer);
      window.removeEventListener("resize", resize);
    };
  }, []);

  /* ---------------------- 2) Particle layer ---------------------- */
  useEffect(() => {
    const canvas = partRef.current;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let raf;
    const tick = (t) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const s = sim.current;
      const list = s.particles;

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];

        if (s.mode === "form") {
          p.x += (p.tx - p.x) * 0.1;
          p.y += (p.ty - p.y) * 0.1;
          p.alpha = Math.min(1, p.alpha + 0.05);
        } else if (s.mode === "hold") {
          // halka sa shimmer
          p.x += (p.tx + Math.sin(t / 400 + p.phase) * 0.7 - p.x) * 0.15;
          p.y += (p.ty + Math.cos(t / 450 + p.phase) * 0.7 - p.y) * 0.15;
        } else if (s.mode === "explode") {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 1.02;
          p.vy *= 1.02;
          p.alpha -= 0.035;
          if (p.alpha <= 0) {
            list.splice(i, 1);
            continue;
          }
        }

        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  /* ---------------------- 3) Sequence: 1 2 3 Happy Birthday to My Roohi ---------------------- */
  const formWord = (text) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const { pts: targets, gap } = buildTargets(text, w, h);

    sim.current.particles = targets.map((t) => {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(w, h) * (0.4 + Math.random() * 0.5);
      return {
        x: w / 2 + Math.cos(angle) * dist,
        y: h / 2 + Math.sin(angle) * dist,
        tx: t.x,
        ty: t.y,
        r: gap * (0.32 + Math.random() * 0.28),
        color: PINKS[Math.floor(Math.random() * PINKS.length)],
        alpha: 0,
        phase: Math.random() * 10,
        vx: 0,
        vy: 0,
      };
    });
    sim.current.mode = "form";
  };

  const explode = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    sim.current.particles.forEach((p) => {
      const dx = p.x - w / 2;
      const dy = p.y - h / 2;
      const len = Math.hypot(dx, dy) || 1;
      const speed = 3 + Math.random() * 7;
      p.vx = (dx / len) * speed + (Math.random() - 0.5) * 3;
      p.vy = (dy / len) * speed + (Math.random() - 0.5) * 3;
    });
    sim.current.mode = "explode";
  };
const start = async () => {
  const token = ++runToken.current;
  const cancelled = () => token !== runToken.current;

  // sound shuru (click ke andar hona zaroori hai)
  if (!audio.current) audio.current = createAudio();
  audio.current.ctx.resume();
  audio.current.startAmbient();

  sim.current.particles = [];
  setPhase("running");
  await sleep(300);

  for (let i = 0; i < WORDS.length; i++) {
    if (cancelled()) return;
    const word = WORDS[i];
    const last = i === WORDS.length - 1;
    const digit = isDigit(word);
formWord(word);
speak(SPEECH[i], last ? { rate: 0.8, pitch: 1.3 } : undefined);
if (last) {
  // play the Happy Birthday tune softly after the voice finishes
  setTimeout(() => {
    if (!cancelled()) audio.current?.birthday();
  }, 1800);
}

    await sleep(digit ? 700 : 900);
    if (cancelled()) return;

    sim.current.mode = "hold";
    if (last) break;
    await sleep(digit ? 500 : 800);
    if (cancelled()) return;

    audio.current.whoosh();
    explode();
    await sleep(550);
  }

  if (!cancelled()) setPhase("done");
};
 useEffect(
  () => () => {
    runToken.current += 1;
    audio.current?.stop();
  },
  []
);
  /* ---------------------- UI ---------------------- */
  return (
    <div style={styles.wrap}>
      <canvas ref={rainRef} style={styles.canvas} />
      <canvas ref={partRef} style={styles.canvas} />

      {phase === "idle" && (
        <div style={styles.center}>
          <button style={styles.playBtn} onClick={start} aria-label="Start">
            ▶
          </button>
        </div>
      )}
{phase === "done" && (
  <>
    <div style={styles.cake}>🎂</div>
    <button
  style={styles.replay}
  onClick={() => {
    audio.current?.stop();
    onFinish();
  }}
>
  Next →
</button>
  </>
)}

      <style>{`
        @keyframes float {
          0%, 100% { transform: translate(-50%, 0); }
          50%      { transform: translate(-50%, -12px); }
        }
        @media (prefers-reduced-motion: reduce) {
          * { animation: none !important; }
        }
      `}</style>
    </div>
  );
}

const styles = {
  wrap: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "#000",
    overflow: "hidden",
    zIndex: 9999,
  },
  canvas: { position: "absolute", inset: 0, display: "block" },
  center: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: "50%",
    border: "2px solid #ff3fa4",
    background: "rgba(0,0,0,0.7)",
    color: "#ff7ac2",
    fontSize: 28,
    cursor: "pointer",
    boxShadow: "0 0 24px #ff2e9a",
  },
  cake: {
    position: "absolute",
    top: "8%",
    left: "50%",
    transform: "translate(-50%, 0)",
    fontSize: "clamp(72px, 14vw, 150px)",
    filter: "drop-shadow(0 0 18px #ff2e9a)",
    animation: "float 2.4s ease-in-out infinite",
  },
  replay: {
    position: "absolute",
    bottom: "8%",
    left: "50%",
    transform: "translateX(-50%)",
    padding: "10px 28px",
    borderRadius: 999,
    border: "2px solid #ff3fa4",
    background: "rgba(0,0,0,0.6)",
    color: "#ff9ad0",
    fontSize: 18,
    cursor: "pointer",
  },
};