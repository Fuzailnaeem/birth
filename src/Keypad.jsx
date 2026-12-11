import { useMemo, useState } from "react";

const PASSWORD = "121204"; // 12 12 04
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];
const FLOWERS = ["🌸", "🌷", "🪻", "🌺", "💜", "🌼", "🪷"];

export default function Keypad({ onUnlock }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);

  // Girte hue phool: ek baar random bante hain, re-render par change nahi hote
  const petals = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        emoji: FLOWERS[i % FLOWERS.length],
        left: Math.random() * 100,
        size: 18 + Math.random() * 26,
        duration: 9 + Math.random() * 9,
        delay: -Math.random() * 15,
        drift: (Math.random() - 0.5) * 120,
      })),
    []
  );

  const press = (k) => {
    if (error || success) return;
    if (k === "C") return setCode("");
    if (k === "⌫") return setCode((c) => c.slice(0, -1));
    if (code.length >= PASSWORD.length) return;

    const next = code + k;
    setCode(next);

    if (next.length === PASSWORD.length) {
      if (next === PASSWORD) {
        setSuccess(true);
        setTimeout(onUnlock, 900);
      } else {
        setError(true);
        setTimeout(() => {
          setCode("");
          setError(false);
        }, 700);
      }
    }
  };

  return (
    <div style={styles.wrap}>
      <style>{css}</style>

      {/* Girte phool */}
      {petals.map((p) => (
        <span
          key={p.id}
          className="petal"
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

      {/* Card */}
      <div style={styles.card} className={success ? "card-success" : ""}>
        <div style={styles.topFlower}>🪻</div>
        <h2 style={styles.title}>Enter the secret code</h2>
        <p style={styles.sub}>ek khaas date ✨</p>

        <div style={{ ...styles.dots, animation: error ? "shake .4s" : "none" }}>
          {Array.from({ length: PASSWORD.length }).map((_, i) => {
            const filled = i < code.length;
            return (
              <span
                key={i}
                style={{
                  ...styles.dot,
                  borderColor: error ? "#ff6b8a" : "#d9a8ff",
                  background: filled ? "rgba(255,255,255,0.12)" : "transparent",
                  marginRight: i % 2 === 1 && i < 5 ? 18 : 8, // groups: 12 12 04
                }}
              >
                {filled && <span className="bloom">{error ? "🥀" : "🌸"}</span>}
              </span>
            );
          })}
        </div>

        <div style={styles.grid}>
          {KEYS.map((k) => (
            <button key={k} className="key" onClick={() => press(k)}>
              {k}
            </button>
          ))}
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
    background:
      "radial-gradient(circle at 20% 15%, #6a2fb0 0%, transparent 45%)," +
      "radial-gradient(circle at 85% 85%, #b0409a 0%, transparent 45%)," +
      "linear-gradient(160deg, #1a0b2e 0%, #3b1a6b 55%, #2a1050 100%)",
    fontFamily: '"Segoe UI", Arial, sans-serif',
  },
  card: {
    position: "relative",
    zIndex: 2,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 18,
    padding: "34px 30px 30px",
    borderRadius: 32,
    background: "rgba(255, 255, 255, 0.08)",
    border: "1px solid rgba(233, 196, 255, 0.35)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    boxShadow: "0 0 50px rgba(176, 90, 255, 0.35), inset 0 0 30px rgba(255,255,255,0.05)",
  },
  topFlower: {
    fontSize: 44,
    marginBottom: -6,
    filter: "drop-shadow(0 0 12px #c77dff)",
    animation: "sway 3s ease-in-out infinite",
  },
  title: {
    margin: 0,
    color: "#f3e1ff",
    fontSize: 22,
    fontWeight: 600,
    letterSpacing: 0.5,
    textShadow: "0 0 14px rgba(199,125,255,0.8)",
  },
  sub: { margin: "-10px 0 0", color: "#d9a8ff", fontSize: 14, opacity: 0.85 },
  dots: { display: "flex" },
  dot: {
    width: 30,
    height: 30,
    borderRadius: "50%",
    border: "2px solid #d9a8ff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 17,
    transition: "all .2s",
  },
  grid: { display: "grid", gridTemplateColumns: "repeat(3, 74px)", gap: 14, marginTop: 4 },
};

const css = `
  .key {
    height: 74px;
    border-radius: 50%;
    border: 2px solid rgba(217,168,255,0.7);
    background: linear-gradient(145deg, rgba(199,125,255,0.22), rgba(120,60,200,0.12));
    color: #f6e9ff;
    font-size: 24px;
    font-family: inherit;
    cursor: pointer;
    box-shadow: 0 0 14px rgba(176,90,255,0.35);
    transition: transform .12s, box-shadow .2s, background .2s;
  }
  .key:hover {
    box-shadow: 0 0 24px rgba(214,140,255,0.8);
    background: linear-gradient(145deg, rgba(214,140,255,0.4), rgba(150,80,230,0.25));
  }
  .key:active { transform: scale(0.9); }

  .petal {
    position: absolute;
    top: -60px;
    z-index: 1;
    opacity: 0.85;
    pointer-events: none;
    animation-name: fall;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }
  @keyframes fall {
    0%   { transform: translate(0, -10vh) rotate(0deg); }
    100% { transform: translate(var(--drift), 115vh) rotate(360deg); }
  }
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    25% { transform: translateX(-8px); }
    75% { transform: translateX(8px); }
  }
  @keyframes sway {
    0%,100% { transform: rotate(-8deg); }
    50% { transform: rotate(8deg); }
  }
  @keyframes pop {
    0% { transform: scale(0); }
    70% { transform: scale(1.4); }
    100% { transform: scale(1); }
  }

  .bloom { display: inline-block; animation: pop .25s ease-out; }

  .card-success { animation: glow 0.9s ease-in-out; }
  @keyframes glow {
    50% { box-shadow: 0 0 90px rgba(255,160,255,0.95), inset 0 0 40px rgba(255,255,255,0.2); transform: scale(1.04); }
  }

  @media (prefers-reduced-motion: reduce) {
    .petal, .bloom { animation: none !important; }
  }
`;