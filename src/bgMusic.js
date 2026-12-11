import musicFile from "./music.mp3";

const MAX_VOLUME = 0.45;

const audio = new Audio(musicFile);
audio.loop = true;
audio.volume = 0;

let fadeTimer = null;
let wantPlaying = false; // user ne music on rakhi hai ya nahi
let resumeAfterHide = false;
let listening = false;

function fadeIn() {
  clearInterval(fadeTimer);
  fadeTimer = setInterval(() => {
    const next = Math.min(MAX_VOLUME, audio.volume + 0.03);
    try {
      audio.volume = next;
    } catch {
      /* iOS volume change allow nahi karta */
    }
    if (next >= MAX_VOLUME) clearInterval(fadeTimer);
  }, 90);
}

export async function playMusic() {
  wantPlaying = true;
  try {
    await audio.play();
    fadeIn();
    return true;
  } catch (err) {
    if (err && err.name !== "AbortError") console.error("Music play nahi hui:", err);
    return false;
  }
}

export function pauseMusic() {
  wantPlaying = false;
  clearInterval(fadeTimer);
  audio.pause();
}

export function isPlaying() {
  return !audio.paused;
}

// Pehli tap/click/key par music shuru (browser autoplay rules ki wajah se)
export function startOnFirstInteraction() {
  if (listening) return;
  listening = true;
  const events = ["pointerdown", "touchstart", "keydown", "click"];
  const handler = async () => {
    const ok = await playMusic();
    if (ok) events.forEach((e) => window.removeEventListener(e, handler));
  };
  events.forEach((e) => window.addEventListener(e, handler));

  // Tab chhupne par pause, wapas aane par resume
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      resumeAfterHide = !audio.paused;
      if (resumeAfterHide) audio.pause();
    } else if (resumeAfterHide && wantPlaying) {
      resumeAfterHide = false;
      audio.play().catch(() => {});
    }
  });
}
