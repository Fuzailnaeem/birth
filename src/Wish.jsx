import { useEffect, useMemo, useRef, useState } from "react";

const FLOWERS = ["🌸", "🌷", "🪻", "🌺", "💜", "🌼", "🪷"];
const COLORS = ["#ff8cc8", "#d68cff", "#ffd9f5", "#ff5aa8", "#c77dff", "#fff0f3"];
const CANDLES = 3;

// Phoonk ki sensitivity: chota number = halki awaaz par bhi bujh jayegi
const BLOW_LEVEL = 0.08;
const BLOW_FRAMES = 6;

// Music URL - replace with your own hosted MP3 link if needed
// This uses a royalty-free birthday tune. For best results, host your own MP3.
const MUSIC_URL =
  "https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=happy-birthday-114762.mp3";

export default function Wish({ onNext }) {
  const [out, setOut] = useState(false);
  // idle | asking | listening | denied | insecure | nomic
  const [micState, setMicState] = useState("idle");
  const [musicOn, setMusicOn] = useState(false);
  const canvasRef = useRef(null);
  const micRef = useRef(null);
  const audioRef = useRef(null);

  const petals = useMemo(
    () =>
      Array.from({ length: 18 }, (_, k) => ({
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

  /* ---------- Music helpers ---------- */
  const startMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        setMusicOn(true);
        // gentle fade-in
        let v = 0;
        const fade = setInterval(() => {
          v = Math.min(0.6, v + 0.04);
          audio.volume = v;
          if (v >= 0.6) clearInterval(fade);
        }, 80);
      })
      .catch(() => {
        // autoplay blocked — will retry on next user gesture
      });
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      startMusic();
    } else {
      audio.pause();
      setMusicOn(false);
    }
  };

  /* ---------- Mic band karne ka helper ---------- */
  const stopMic = () => {
    const m = micRef.current;
    if (!m) return;
    cancelAnimationFrame(m.raf);
    m.stream?.getTracks().forEach((t) => t.stop());
    m.ctx?.close().catch(() => {});
    micRef.current = null;
  };

  const blow = () => {
    stopMic();
    setOut(true);
    // Music ko thoda tez karo jab candles bujhein
    const audio = audioRef.current;
    if (audio && audio.paused) startMusic();
  };

  /* ---------- Mic se phoonk detect karna ---------- */
  const startMic = async () => {
    // Start music on user gesture (mic button click counts)
    startMusic();

    // 1) HTTPS check: http://192.168... par mic available hi nahi hota
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicState(window.isSecureContext ? "nomic" : "insecure");
      return;
    }

    // 2) AudioContext click ke andar, await se PEHLE banao (iPhone ke liye zaroori)
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    ctx.resume().catch(() => {});

    setMicState("asking");

    try {
      // 3) Yahan browser mic ki permission popup dikhata hai
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      if (ctx.state === "suspended") await ctx.resume();

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let loud = 0;

      const m = { stream, ctx, raf: 0 };
      micRef.current = m;
      setMicState("listening");

      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        loud = rms > BLOW_LEVEL ? loud + 1 : Math.max(0, loud - 1);
        if (loud > BLOW_FRAMES) return blow(); // lagataar phoonk
        m.raf = requestAnimationFrame(loop);
      };
      loop();
    } catch (err) {
      ctx.close().catch(() => {});
      if (err && (err.name === "NotAllowedError" || err.name === "SecurityError")) {
        setMicState("denied");
      } else {
        setMicState("nomic");
      }
    }
  };

  useEffect(() => {
    return () => {
      stopMic();
      const a = audioRef.current;
      if (a) {
        a.pause();
      }
    };
  }, []);

  /* ---------- Fireworks ---------- */
  useEffect(() => {
    if (!out) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let parts = [];
    const burst = (x, y) => {
      const base = COLORS[Math.floor(Math.random() * COLORS.length)];
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 1.5 + Math.random() * 5;
        parts.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 1,
          color: Math.random() > 0.3 ? base : COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
    };
    const randBurst = () =>
      burst(
        canvas.width * (0.15 + Math.random() * 0.7),
        canvas.height * (0.1 + Math.random() * 0.4)
      );

    randBurst();
    const t1 = setTimeout(randBurst, 250);
    const t2 = setTimeout(randBurst, 500);
    const timer = setInterval(randBurst, 750);

    let raf;
    const tick = () => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";

      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.vx *= 0.99;
        p.life -= 0.012;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(timer);
      window.removeEventListener("resize", resize);
    };
  }, [out]);

  const micLabel =
    micState === "asking"
      ? "🎤 Permission allow karo..."
      : micState === "listening"
      ? "🎤 Phoonk maaro..."
      : "🎤 Phoonk maaro";

  const noteText = {
    denied: "Mic block hai. Browser ki address bar mein 🔒 par tap karke Microphone allow karo, ya tap se bujha do 🌸",
    insecure: "Mic sirf HTTPS link par chalta hai. Tap se bujha do 🌸",
    nomic: "Is device par mic nahi mila, tap se bujha do 🌸",
  }[micState];

  return (
    <div style={styles.wrap}>
      <style>{css}</style>

      {/* Background music */}
      <audio ref={audioRef} src={MUSIC_URL} loop preload="auto" />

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

      <canvas ref={canvasRef} style={styles.canvas} />

      {/* Music toggle button (top-right) */}
      <button
        className="music-btn"
        onClick={toggleMusic}
        aria-label={musicOn ? "Music band karo" : "Music chalao"}
        title={musicOn ? "Music band karo" : "Music chalao"}
      >
        {musicOn ? "🔊" : "🔇"}
      </button>

      <div style={styles.column}>
        {!out ? (
          <>
            <h2 style={styles.title}>Ek wish maango 🤍</h2>
            <p style={styles.sub}>Dil mein dua karo, phir candles bujha do</p>
          </>
        ) : (
          <>
            <h2 className="pop" style={styles.bigTitle}>
              Happy Birthday Roohi 🎉
            </h2>
            <p className="pop" style={styles.sub}>
              Allah tumhari har jaiz wish qubool farmaye 🤲
            </p>
          </>
        )}

        {/* Cake: candles par tap karne se bhi bujh jati hain */}
        <div
          className="cake"
          onClick={!out ? blow : undefined}
          role="button"
          aria-label="Candles bujhao"
        >
          <div className="candles">
            {Array.from({ length: CANDLES }).map((_, i) => (
              <div className="candle" key={i}>
                <div
                  className={`flame${out ? " off" : ""}`}
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
                <div className={`smoke${out ? " on" : ""}`} />
                <div className="stick" />
              </div>
            ))}
          </div>
          <div className="tier top" />
          <div className="tier bottom" />
          <div className="plate" />
        </div>

        {!out && (
          <div style={styles.actions}>
            <button
              className="btn"
              onClick={startMic}
              disabled={micState === "asking" || micState === "listening"}
            >
              {micLabel}
            </button>
            <button className="btn ghost" onClick={blow}>
              Ya tap karo 🕯️
            </button>
            {noteText && <p style={styles.note}>{noteText}</p>}
          </div>
        )}

        {out && (
          <button className="btn pop" onClick={onNext}>
            Next 💌
          </button>
        )}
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
  canvas: {
    position: "fixed",
    inset: 0,
    zIndex: 1,
    pointerEvents: "none",
  },
  column: {
    position: "relative",
    zIndex: 2,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 18,
    textAlign: "center",
    maxWidth: 360,
  },
  title: {
    margin: 0,
    color: "#f3e1ff",
    fontSize: 26,
    textShadow: "0 0 14px rgba(199,125,255,0.8)",
  },
  bigTitle: {
    margin: 0,
    color: "#fff5ff",
    fontSize: "clamp(28px, 7vw, 40px)",
    textShadow: "0 0 20px rgba(255,140,220,0.95)",
  },
  sub: { margin: 0, color: "#d9a8ff", fontSize: 15 },
  actions: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 10,
  },
  note: { margin: 0, color: "#ffb3c8", fontSize: 13, lineHeight: 1.5 },
};

const css = `
  /* ----- Music toggle button ----- */
  .music-btn {
    position: fixed;
    top: 16px;
    right: 16px;
    z-index: 5;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid rgba(255,190,240,0.7);
    background: rgba(0,0,0,0.35);
    color: #fff;
    font-size: 20px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    backdrop-filter: blur(6px);
    transition: transform .12s, box-shadow .2s;
    box-shadow: 0 0 18px rgba(214,100,230,0.5);
  }
  .music-btn:hover { box-shadow: 0 0 26px rgba(240,140,255,0.9); }
  .music-btn:active { transform: scale(0.9); }

  /* ----- Cake ----- */
  .cake { position: relative; width: 240px; height: 230px; cursor: pointer; margin-top: 30px; }
  .plate { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
    width: 270px; height: 14px; border-radius: 50%; background: rgba(255,255,255,0.35); }
  .tier { position: absolute; left: 50%; transform: translateX(-50%); border-radius: 14px;
    box-shadow: 0 0 24px rgba(214,100,230,0.5); }
  .tier.bottom { bottom: 10px; width: 230px; height: 80px;
    background: linear-gradient(180deg, #ff9ed2, #d65fa8); }
  .tier.top { bottom: 90px; width: 160px; height: 62px;
    background: linear-gradient(180deg, #d9a8ff, #9a5fe0); }
  .tier.top::before, .tier.bottom::before { content: ""; position: absolute; top: 0; left: 0; right: 0;
    height: 14px; border-radius: 14px 14px 10px 10px; background: rgba(255,255,255,0.75); }

  .candles { position: absolute; bottom: 150px; left: 50%; transform: translateX(-50%);
    display: flex; gap: 26px; z-index: 3; }
  .candle { position: relative; width: 10px; height: 44px; }
  .stick { position: absolute; bottom: 0; width: 10px; height: 34px; border-radius: 3px;
    background: repeating-linear-gradient(45deg, #fff3f5 0 6px, #ff8cc8 6px 12px); }
  .flame { position: absolute; top: -2px; left: 50%; width: 12px; height: 22px; margin-left: -6px;
    border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
    background: radial-gradient(circle at 50% 70%, #fff7c2, #ffb347 60%, rgba(255,120,60,0.2));
    box-shadow: 0 0 16px 6px rgba(255,190,80,0.7);
    transform-origin: 50% 90%; animation: flicker 0.35s ease-in-out infinite alternate;
    transition: opacity .3s, transform .3s; }
  .flame.off { opacity: 0; transform: scale(0); animation: none; }
  @keyframes flicker {
    from { transform: scale(1) rotate(-3deg); }
    to   { transform: scale(1.1, 0.92) rotate(3deg); }
  }
  .smoke { position: absolute; top: 8px; left: 50%; width: 6px; height: 6px; margin-left: -3px;
    border-radius: 50%; background: rgba(255,255,255,0.6); opacity: 0; }
  .smoke.on { animation: smoke 1.8s ease-out forwards; }
  @keyframes smoke {
    0% { opacity: 0.8; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(-50px) scale(6); }
  }

  /* ----- Buttons ----- */
  .btn { padding: 12px 26px; border-radius: 26px; border: 2px solid rgba(255,190,240,0.8);
    background: linear-gradient(145deg, rgba(214,140,255,0.45), rgba(176,64,154,0.35));
    color: #fff; font-size: 17px; font-family: inherit; cursor: pointer;
    box-shadow: 0 0 22px rgba(214,100,230,0.6); transition: transform .12s, box-shadow .2s; }
  .btn:hover:not(:disabled) { box-shadow: 0 0 32px rgba(240,140,255,0.95); }
  .btn:active:not(:disabled) { transform: scale(0.94); }
  .btn:disabled { opacity: 0.75; cursor: default; }
  .btn.ghost { background: rgba(0,0,0,0.25); font-size: 15px; padding: 9px 20px; }

  .pop { animation: pop .8s cubic-bezier(0.34,1.56,0.64,1); }
  @keyframes pop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }

  /* ----- Petals ----- */
  .petal { position: absolute; top: -60px; z-index: 1; opacity: 0.85; pointer-events: none;
    animation-name: fall; animation-timing-function: linear; animation-iteration-count: infinite; }
  @keyframes fall {
    0%   { transform: translate(0, -10vh) rotate(0deg); }
    100% { transform: translate(var(--drift), 115vh) rotate(360deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .petal, .flame, .pop, .smoke.on { animation: none !important; }
  }
`;