import { EdgeTTS } from "node-edge-tts";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const SRC = "src";
const OUT = "public/audio";
const VOICE = "ar-SA-HamedNeural";

// code ki saari strings jin mein Arabic ho
const STR_RE = /(["'`])((?:(?!\1)[^\n\\])*[\u0600-\u06FF](?:(?!\1)[^\n\\])*)\1/g;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

// ---------- Strings collect karo ----------
const found = new Set();
for (const f of walk(SRC)) {
  if (!/\.(js|jsx|ts|tsx|json)$/.test(f)) continue;
  const code = fs.readFileSync(f, "utf8");
  for (const m of code.matchAll(STR_RE)) {
    const s = m[2].trim();
    const arabicChars = (s.match(/[\u0600-\u06FF]/g) || []).length;
    const latinChars = (s.match(/[A-Za-z]/g) || []).length;
    // sirf wahi strings jo zyada tar Arabic hon (Roman Urdu explanations skip)
    if (arabicChars > 0 && latinChars <= arabicChars * 0.3) found.add(s);
  }
}

console.log(`${found.size} Arabic strings mili`);
fs.mkdirSync(OUT, { recursive: true });

const tts = new EdgeTTS({ voice: VOICE, lang: "ar-SA" });
const manifest = {};
const failed = [];

// ---------- Audio banao (retry + delay ke saath) ----------
for (const t of found) {
  const name =
    crypto.createHash("md5").update(t, "utf8").digest("hex").slice(0, 12) + ".mp3";
  const file = path.join(OUT, name);

  if (fs.existsSync(file)) {
    manifest[t] = name; // pehle se bani hui file
    continue;
  }

  let ok = false;
  for (let attempt = 1; attempt <= 4 && !ok; attempt++) {
    try {
      await tts.ttsPromise(t, file);
      ok = true;
      console.log("made:", t);
    } catch (e) {
      console.log(`retry ${attempt} (${e.message}):`, t);
      await sleep(2000 * attempt); // 2s, 4s, 6s, 8s
    }
  }

  if (ok) {
    manifest[t] = name;
  } else {
    failed.push(t);
    console.log("FAILED:", t);
  }

  await sleep(600); // har request ke beech thoda break
}

fs.writeFileSync(
  path.join(OUT, "manifest.json"),
  JSON.stringify(manifest, null, 1),
  "utf8"
);

console.log(`\nho gaya: ${Object.keys(manifest).length} files ready`);
if (failed.length) {
  console.log(`${failed.length} fail hui, script dobara chalao:`);
  failed.forEach((t) => console.log(" -", t));
}