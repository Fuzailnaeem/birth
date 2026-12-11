import { useEffect, useRef, useState } from "react";

import BirthdayMatrix from "./BirthdayMatrix";
import Keypad from "./Keypad";
import Surprise from "./Surprise";
import Duas from "./duas";
import Wish from "./Wish";
import PixelDrawer from "./BinaryPortrait";
import Finale from "./Finale";
import {
  startOnFirstInteraction,
  playMusic,
  pauseMusic,
  isPlaying,
} from "./bgMusic";

const nextBtn = {
  position: "fixed",
  bottom: 16,
  right: 16,
  zIndex: 50,
  padding: "12px 20px",
  borderRadius: 24,
  border: 0,
  background: "#d68cff",
  color: "#2a0a1c",
  fontSize: 16,
  cursor: "pointer",
};

const musicBtn = {
  position: "fixed",
  top: 16,
  right: 16,
  zIndex: 60,
  width: 44,
  height: 44,
  borderRadius: "50%",
  border: "2px solid rgba(255,190,240,0.7)",
  background: "rgba(0,0,0,0.35)",
  color: "#fff",
  fontSize: 20,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

// Keeps the canvas clear of the fixed button and gives the page a background
const pixelPage = {
  minHeight: "100vh",
  padding: "20px 12px 90px",
  boxSizing: "border-box",
  background: "#fff",
};

export default function App() {
  const [step, setStep] = useState("birthday");
  const [musicOn, setMusicOn] = useState(false);
  const resumeAfterDuas = useRef(false); // duas se pehle music on thi ya nahi

  // Music poori website par chalti rahegi (App kabhi unmount nahi hota)
  useEffect(() => {
    startOnFirstInteraction();
    const id = setInterval(() => setMusicOn(isPlaying()), 500);
    return () => clearInterval(id);
  }, []);

  // Duas wale step mein music band rahegi
  useEffect(() => {
    if (step === "duas") {
      resumeAfterDuas.current = isPlaying();
      pauseMusic();
      setMusicOn(false);
    }
  }, [step]);

  const toggleMusic = (e) => {
    e.stopPropagation();
    if (isPlaying()) {
      pauseMusic();
      setMusicOn(false);
    } else {
      playMusic();
      setMusicOn(true);
    }
  };

  let page;
  switch (step) {
    // STEP 1: Birthday Matrix
    case "birthday":
      page = <BirthdayMatrix onFinish={() => setStep("lock")} />;
      break;

    // STEP 2: Keypad
    case "lock":
      page = <Keypad onUnlock={() => setStep("heart")} />;
      break;

    // STEP 3: Heart photos
    case "heart":
      page = (
        <>
          <Surprise />
          <button onClick={() => setStep("duas")} style={nextBtn}>
            Duayein 🤲
          </button>
        </>
      );
      break;

    // STEP 4: Duas
    case "duas":
      page = (
        <>
          <Duas />
          <button
            onClick={() => {
              setStep("wish");
              if (resumeAfterDuas.current) playMusic(); // duas ke baad music wapas
            }}
            style={nextBtn}
          >
            Ek wish 🎂
          </button>
        </>
      );
      break;

    // STEP 5: Candles + Fireworks
    case "wish":
      page = <Wish onNext={() => setStep("pixel")} />;
      break;

    // STEP 6: Pixel drawing
    case "pixel":
      page = (
        <div style={pixelPage}>
          <PixelDrawer />
          <button onClick={() => setStep("finale")} style={nextBtn}>
            Final Message ❤️
          </button>
        </div>
      );
      break;

    // STEP 7 (last): Deep message
    case "finale":
    default:
      page = <Finale />;
  }

  return (
    <>
      {page}
      {step !== "duas" && (
      <button
        type="button"
        onClick={toggleMusic}
        style={musicBtn}
        aria-label={musicOn ? "Music band karo" : "Music chalao"}
      >
        {musicOn ? "🔊" : "🔇"}
      </button>
      )}
    </>
  );
}
