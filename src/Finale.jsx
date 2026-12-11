import { useEffect, useMemo, useState } from "react";

const FLOWERS = ["🌸", "🌷", "🪻", "🌺", "💜", "🌼", "🪷"];

// ✏️ Yahan apna message badlein
const LINES = [
  { text: "Roohi, tum best ho. 🤍", big: true },
  { text: "Tum mujhe bina kahe samajh leti ho, aur tumhare saath mujhe sukoon milta hai." },
  { text: "Mere liye tum Allah ki taraf se ek khoobsurat dua ka jawab ho, jis par main har roz shukr karta hoon." },
  { text: "Meri dua hai ke Allah humein ek doosre ke liye aankhon ki thandak banaye, aur har haal mein saath rakhe. InshaAllah." },
];

const GAP = 2600; // ms: ek line se doosri line tak

export default function Finale() {
  const [started, setStarted] = useState(false);
  const [shown, setShown] = useState(0);

  // Intro tap: message yahin se shuru
  const handleStart = () => {
    if (started) return;
    setStarted(true);
  };

  /* ---------- Line reveal timer (tap ke baad hi) ---------- */
  useEffect(() => {
    if (!started) return;
    if (shown >= LINES.length + 1) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 800 : GAP);
    return () => clearTimeout(id);
  }, [shown, started]);

  const petals = useMemo(
    () =>
      Array.from({ length: 22 }, (_, k) => ({
        id: k,
        emoji: FLOWERS[k % FLOWERS.length],
        left: Math.random() * 100,
        size: 18 + Math.random() * 26,
        duration: 9 + Math.random() * 9,
        delay: -Math.random() * 15,
        drift: (Math.random() - 0.5) * 120,
      })),
    []
  );

  return (
    <div style={styles.wrap}>
      <style>{css}</style>

      {/* Intro: tap karo */}
      <div
        className={`intro${started ? " hide" : ""}`}
        onClick={handleStart}
        role="button"
        tabIndex={started ? -1 : 0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") handleStart();
        }}
      >
        <div className="intro-flower">🪻</div>
        <p className="intro-text">Roohi, ye tumhare liye hai 💜</p>
        <button className="intro-btn" type="button">
          Tap karo ✨
        </button>
      </div>

      {petals.map((p) => (
        <span
          key={p.id}
          className="petal"
          aria-hidden="true"
          style={{
            left: `${p.left}%`,
            fontSize: p.size,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            "--drift": `${p.drift}px`,
          }}
        >
          {p.emoji}
        </span>
      ))}

      <div style={styles.card}>
        <div style={styles.topFlower}>🪻</div>

        {LINES.map((l, i) => (
          <p
            key={i}
            className={`line${shown > i ? " on" : ""}`}
            style={l.big ? styles.big : styles.line}
          >
            {l.text}
          </p>
        ))}

        <div className={`ameen${shown > LINES.length ? " on" : ""}`}>
          <span style={styles.ameenText}>Ameen 🤲</span>
          <span className="heart">❤️</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    position: "relative",
    minHeight: "100vh",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px 14px",
    boxSizing: "border-box",
    background:
      "radial-gradient(circle at 20% 15%, #6a2fb0 0%, transparent 45%)," +
      "radial-gradient(circle at 85% 85%, #b0409a 0%, transparent 45%)," +
      "linear-gradient(160deg, #1a0b2e 0%, #3b1a6b 55%, #2a1050 100%)",
    fontFamily: '"Segoe UI", Arial, sans-serif',
  },
  card: {
    position: "relative",
    zIndex: 2,
    width: "100%",
    maxWidth: 520,
    boxSizing: "border-box",
    padding: "32px 26px",
    borderRadius: 32,
    background: "rgba(255, 255, 255, 0.08)",
    border: "1px solid rgba(233, 196, 255, 0.35)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    boxShadow:
      "0 0 50px rgba(176, 90, 255, 0.35), inset 0 0 30px rgba(255,255,255,0.05)",
    textAlign: "center",
  },
  topFlower: {
    fontSize: 44,
    marginBottom: 10,
    filter: "drop-shadow(0 0 12px #c77dff)",
    animation: "sway 3s ease-in-out infinite",
  },
  big: {
    margin: "0 0 18px",
    fontSize: 30,
    fontWeight: 700,
    color: "#fff5ff",
    textShadow: "0 0 18px rgba(214,140,255,0.9)",
  },
  line: {
    margin: "0 0 16px",
    fontSize: 17,
    lineHeight: 1.8,
    color: "#f6e9ff",
  },
  ameenText: { color: "#ffd9f5", fontSize: 20, textShadow: "0 0 14px rgba(255,140,220,0.8)" },
};

const css = `
  @supports (min-height: 100dvh) {
    body, #root { margin: 0; }
  }

  /* ----- Intro overlay ----- */
  .intro {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    cursor: pointer;
    background:
      radial-gradient(circle at 20% 15%, #6a2fb0 0%, transparent 45%),
      radial-gradient(circle at 85% 85%, #b0409a 0%, transparent 45%),
      linear-gradient(160deg, #1a0b2e 0%, #3b1a6b 55%, #2a1050 100%);
    transition: opacity 1.2s ease, visibility 1.2s ease;
    -webkit-tap-highlight-color: transparent;
  }
  .intro.hide { opacity: 0; visibility: hidden; pointer-events: none; }
  .intro-flower { font-size: 64px; filter: drop-shadow(0 0 16px #c77dff); animation: sway 3s ease-in-out infinite; }
  .intro-text { margin: 0; padding: 0 16px; text-align: center; color: #fff5ff; font-size: 22px; text-shadow: 0 0 16px rgba(214,140,255,0.9); }
  .intro-btn {
    margin-top: 6px;
    padding: 12px 30px;
    font-size: 18px;
    color: #fff;
    border-radius: 999px;
    border: 2px solid rgba(255,190,240,0.7);
    background: rgba(255,255,255,0.08);
    cursor: pointer;
    box-shadow: 0 0 22px rgba(214,100,230,0.6);
    animation: pulse 1.8s ease-in-out infinite;
  }
  @keyframes pulse {
    0%,100% { transform: scale(1); }
    50% { transform: scale(1.07); }
  }

  /* ----- Text reveal ----- */
  .line { opacity: 0; transform: translateY(12px); transition: opacity 1.4s ease, transform 1.4s ease; }
  .line.on { opacity: 1; transform: translateY(0); }

  .ameen { opacity: 0; transition: opacity 1.4s ease; margin-top: 8px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .ameen.on { opacity: 1; }
  .heart { font-size: 40px; color: #ff4d6d; text-shadow: 0 0 20px rgba(255,77,109,0.9); display: inline-block; }
  .ameen.on .heart { animation: beat 1.4s ease-in-out infinite; }
  @keyframes beat {
    0%,100% { transform: scale(1); }
    15% { transform: scale(1.3); }
    30% { transform: scale(1); }
    45% { transform: scale(1.18); }
  }

  /* ----- Petals ----- */
  .petal { position: absolute; top: -60px; z-index: 1; opacity: 0.85; pointer-events: none;
    animation-name: fall; animation-timing-function: linear; animation-iteration-count: infinite; }
  @keyframes fall {
    0%   { transform: translate(0, -10vh) rotate(0deg); }
    100% { transform: translate(var(--drift), 115vh) rotate(360deg); }
  }
  @keyframes sway { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }

  @media (prefers-reduced-motion: reduce) {
    .petal, .heart, .intro-btn, .intro-flower { animation: none !important; }
    .line, .ameen { transition-duration: 1ms; }
  }
`;