import { useEffect, useMemo, useRef, useState } from "react";

const FLOWERS = ["🌸", "🌷", "🪻", "🌺", "💜", "🌼", "🪷"];

// Audio files yahan se load hongi (script ne public/audio mein banayi hain)
const AUDIO_BASE = "/audio/";

// Har dua: Arabic + transliteration + Roman Urdu matlab + hawala
const DUAS = [
  {
    title: "Aankhon ki thandak",
    ar: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
    tr: "Rabbana hab lana min azwajina wa dhurriyyatina qurrata a‘yunin waj‘alna lil-muttaqina imama",
    ur: "Ae hamare Rab! Hamein hamari biwiyon aur aulad se aankhon ki thandak ata farma, aur hamein parhezgaaron ka imam bana.",
    src: "Surah Al-Furqan 25:74",
  },
  {
    title: "Barkat aur saath",
    ar: "بَارَكَ اللَّهُ لَكِ وَبَارَكَ عَلَيْكِ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ",
    tr: "Barakallahu laki, wa baraka ‘alayki, wa jama‘a baynakuma fi khayr",
    ur: "Allah tumhein barkat de, tum par barkat nazil farmaye, aur tum dono ko khair mein jama rakhe.",
    src: "Hadith — Abu Dawud, Tirmidhi",
  },
  {
    title: "Dilon mein ulfat",
    ar: "اللَّهُمَّ أَلِّفْ بَيْنَ قُلُوبِنَا وَأَصْلِحْ ذَاتَ بَيْنِنَا",
    tr: "Allahumma allif bayna qulubina wa aslih dhata baynina",
    ur: "Ae Allah! Hamare dilon mein ulfat daal de aur hamare aapas ke taluqat sanwar de.",
    src: "Hadith — Abu Dawud",
  },
  {
    title: "Roohi ke liye, dil se",
    ar: "اللَّهُمَّ احْفَظْ مُقَدَّسَ وَبَارِكْ لَهَا فِي عُمُرِهَا وَصِحَّتِهَا وَرِزْقِهَا وَاجْعَلْهَا سَعِيدَةً فِي الدُّنْيَا وَالْآخِرَةِ",
    tr: "Allahummah-fadh Muqaddas, wa barik laha fi ‘umriha wa sihhatiha wa rizqiha, waj‘alha sa‘idatan fid-dunya wal-akhirah",
    ur: "Ae Allah! Muqadas ki hifazat farma, uski umar, sehat aur rizq mein barkat de, aur use dunya aur akhirat mein khush rakh.",
    src: "Apne alfaaz mein dua 🤍",
  },
];

export default function Duas() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [manifest, setManifest] = useState({});
  const touchX = useRef(null);
  const audioRef = useRef(null);
  const last = DUAS.length - 1;
  const d = DUAS[i];

  const go = (n) => setI(Math.max(0, Math.min(last, n)));

  // ---------- Audio manifest load ----------
  useEffect(() => {
    let alive = true;
    fetch(`${AUDIO_BASE}manifest.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((m) => alive && setManifest(m))
      .catch(() => {}); // manifest na mile to browser voice fallback chalega
    return () => {
      alive = false;
    };
  }, []);

  // ---------- Stop helper ----------
  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    setLoading(false);
  };

  // Dua badle ya page band ho to audio ruk jaye
  useEffect(() => {
    stopAudio();
  }, [i]);

  useEffect(() => stopAudio, []);

  // ---------- Speaker click ----------
  const toggleSpeak = () => {
    if (playing || loading) {
      stopAudio();
      return;
    }

    const text = d.ar.trim();
    const file = manifest[text];

    if (file) {
      const audio = new Audio(`${AUDIO_BASE}${file}`);
      audioRef.current = audio;
      setLoading(true);

      audio.addEventListener("playing", () => {
        setLoading(false);
        setPlaying(true);
      });
      audio.addEventListener("ended", () => {
        audioRef.current = null;
        setPlaying(false);
      });
      audio.addEventListener("error", () => {
        audioRef.current = null;
        setLoading(false);
        setPlaying(false);
      });

      audio.play().catch(() => {
        audioRef.current = null;
        setLoading(false);
        setPlaying(false);
      });
      return;
    }

    // Fallback: browser ki apni Arabic voice
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ar-SA";
      u.rate = 0.8;
      u.onend = () => setPlaying(false);
      u.onerror = () => setPlaying(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      setPlaying(true);
    }
  };

  // Keyboard arrows
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight") setI((x) => Math.min(last, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  // Girte hue phool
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

  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
    touchX.current = null;
  };

  return (
    <div style={styles.wrap}>
      <style>{css}</style>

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

      <div style={styles.column}>
        <header style={styles.header}>
          <div style={styles.topFlower}>🪻</div>
          <h1 style={styles.name}>Roohi</h1>
          <p style={styles.sub}>Muqadas ke liye duayein 🤲</p>
        </header>

        <div
          style={styles.card}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {/* key=i makes the content fade in again on every dua */}
          <div key={i} className="slide">
            <div style={styles.titleRow}>
              <h2 style={styles.title}>{d.title}</h2>
              <button
                className={`speaker${playing ? " playing" : ""}${
                  loading ? " loading" : ""
                }`}
                onClick={toggleSpeak}
                aria-label={playing ? "Recitation roko" : "Dua suno"}
                title={playing ? "Roko" : "Suno"}
              >
                {loading ? "⏳" : playing ? "⏹" : "🔊"}
              </button>
            </div>

            <p lang="ar" dir="rtl" style={styles.arabic}>
              {d.ar}
            </p>

            <p style={styles.translit}>{d.tr}</p>
            <p style={styles.meaning}>{d.ur}</p>
            <p style={styles.src}>{d.src}</p>
          </div>

          <div style={styles.nav}>
            <button
              className="navbtn"
              onClick={() => go(i - 1)}
              disabled={i === 0}
              aria-label="Pichli dua"
            >
              ‹
            </button>

            <button
              className="ameen"
              onClick={() => go(i + 1)}
              disabled={i === last}
            >
              {i === last ? "Ameen 🤍" : "Ameen 🤲"}
            </button>

            <button
              className="navbtn"
              onClick={() => go(i + 1)}
              disabled={i === last}
              aria-label="Agli dua"
            >
              ›
            </button>
          </div>

          <div style={styles.dots}>
            {DUAS.map((_, k) => (
              <button
                key={k}
                className={k === i ? "dot active" : "dot"}
                onClick={() => go(k)}
                aria-label={`Dua ${k + 1}`}
              />
            ))}
          </div>
        </div>

        {i === last && (
          <p className="final" style={styles.final}>
            Happy Birthday Roohi 🎂 Allah tumhein hamesha khush rakhe 🌸
          </p>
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
  column: {
    position: "relative",
    zIndex: 2,
    width: "100%",
    maxWidth: 560,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 14,
  },
  header: { textAlign: "center" },
  topFlower: {
    fontSize: 40,
    filter: "drop-shadow(0 0 12px #c77dff)",
    animation: "sway 3s ease-in-out infinite",
  },
  name: {
    margin: "2px 0 0",
    fontFamily: '"Amiri", "Segoe UI", serif',
    fontSize: 44,
    fontWeight: 700,
    color: "#f8ebff",
    textShadow: "0 0 18px rgba(199,125,255,0.9)",
  },
  sub: { margin: "2px 0 0", color: "#d9a8ff", fontSize: 15 },
  card: {
    width: "100%",
    boxSizing: "border-box",
    padding: "26px 22px 20px",
    borderRadius: 32,
    background: "rgba(255, 255, 255, 0.08)",
    border: "1px solid rgba(233, 196, 255, 0.35)",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    boxShadow:
      "0 0 50px rgba(176, 90, 255, 0.35), inset 0 0 30px rgba(255,255,255,0.05)",
    textAlign: "center",
  },
  titleRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    margin: "0 0 14px",
  },
  title: {
    margin: 0,
    color: "#f3e1ff",
    fontSize: 18,
    fontWeight: 600,
    textShadow: "0 0 14px rgba(199,125,255,0.8)",
  },
  arabic: {
    margin: "0 0 16px",
    fontFamily: '"Amiri", "Traditional Arabic", serif',
    fontSize: "clamp(26px, 6.2vw, 34px)",
    lineHeight: 2.1,
    color: "#fff5ff",
    textShadow: "0 0 16px rgba(214,140,255,0.55)",
  },
  translit: {
    margin: "0 0 10px",
    fontStyle: "italic",
    fontSize: 14.5,
    lineHeight: 1.6,
    color: "#e6c9ff",
  },
  meaning: {
    margin: "0 0 10px",
    fontSize: 16,
    lineHeight: 1.65,
    color: "#f6e9ff",
  },
  src: { margin: 0, fontSize: 12.5, color: "#bd90e8", opacity: 0.85 },
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginTop: 22,
  },
  dots: { display: "flex", justifyContent: "center", gap: 8, marginTop: 18 },
  final: {
    margin: "4px 0 0",
    textAlign: "center",
    color: "#ffd9f5",
    fontSize: 16,
    textShadow: "0 0 14px rgba(255,140,220,0.8)",
  },
};

const css = `
  @import url("https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap");

  .speaker {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 50%;
    border: 2px solid rgba(217,168,255,0.7);
    background: linear-gradient(145deg, rgba(199,125,255,0.28), rgba(120,60,200,0.14));
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    box-shadow: 0 0 14px rgba(176,90,255,0.4);
    transition: transform .12s, box-shadow .2s;
  }
  .speaker:hover { box-shadow: 0 0 24px rgba(214,140,255,0.85); }
  .speaker:active { transform: scale(0.9); }
  .speaker.playing {
    border-color: rgba(255,190,240,0.95);
    animation: pulse 1.2s ease-in-out infinite;
  }
  .speaker.loading { opacity: 0.7; cursor: wait; }
  @keyframes pulse {
    0%,100% { box-shadow: 0 0 10px rgba(240,140,255,0.5); transform: scale(1); }
    50%     { box-shadow: 0 0 28px rgba(255,160,240,1);   transform: scale(1.08); }
  }

  .navbtn {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    border: 2px solid rgba(217,168,255,0.7);
    background: linear-gradient(145deg, rgba(199,125,255,0.22), rgba(120,60,200,0.12));
    color: #f6e9ff;
    font-size: 28px;
    line-height: 1;
    cursor: pointer;
    box-shadow: 0 0 14px rgba(176,90,255,0.35);
    transition: transform .12s, box-shadow .2s, opacity .2s;
  }
  .navbtn:hover:not(:disabled) { box-shadow: 0 0 24px rgba(214,140,255,0.8); }
  .navbtn:active:not(:disabled) { transform: scale(0.9); }
  .navbtn:disabled { opacity: 0.3; cursor: default; }

  .ameen {
    height: 52px;
    padding: 0 30px;
    border-radius: 26px;
    border: 2px solid rgba(255,190,240,0.8);
    background: linear-gradient(145deg, rgba(214,140,255,0.45), rgba(176,64,154,0.35));
    color: #fff;
    font-size: 18px;
    font-family: inherit;
    cursor: pointer;
    box-shadow: 0 0 22px rgba(214,100,230,0.6);
    transition: transform .12s, box-shadow .2s, opacity .2s;
  }
  .ameen:hover:not(:disabled) { box-shadow: 0 0 32px rgba(240,140,255,0.95); }
  .ameen:active:not(:disabled) { transform: scale(0.94); }
  .ameen:disabled { opacity: 0.7; cursor: default; }

  .dot {
    width: 10px;
    height: 10px;
    padding: 0;
    border-radius: 50%;
    border: 1.5px solid #d9a8ff;
    background: transparent;
    cursor: pointer;
    transition: all .2s;
  }
  .dot.active {
    background: #f0c8ff;
    box-shadow: 0 0 10px #d68cff;
    transform: scale(1.25);
  }

  .slide { animation: slidein .45s ease-out; }
  @keyframes slidein {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .final { animation: slidein .8s ease-out; }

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
  @keyframes sway {
    0%,100% { transform: rotate(-8deg); }
    50% { transform: rotate(8deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .petal, .slide, .final, .speaker.playing { animation: none !important; }
  }
`;