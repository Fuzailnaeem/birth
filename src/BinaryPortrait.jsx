import React, { useRef, useEffect, useState } from 'react';
import characterImg from './assets/character.jpg'; // imported from src/assets

// ---------- Settings ----------
// The photo is auto-levelled first (darkest -> black, brightest -> white),
// so these only fine-tune the result.
const LOW_PCT = 0.01;   // darkest 1% of pixels become pure dark
const HIGH_PCT = 0.93;  // brightest 7% of pixels become pure bright (lower = brighter)
const GAMMA = 0.5;      // < 1 brightens mid-tones (0.4 = even brighter, 0.8 = darker)
const BOOST = 1.0;      // extra overall brightness multiplier
const SATURATION = 1.3; // colour richness (1 = original)
const MIN_T = 0.035;    // pixels darker than this are NOT drawn
const ONE_T = 0.35;     // brighter than this -> "1", else "0"
const BG = '14,18,28';  // canvas background

const SPRING = 0.05;
const DAMPING = 0.82;
const MOUSE_RADIUS = 80;
const MOUSE_FORCE = 2.6;
const MOVING_COLOR = '#b8ffe6';

const FRAME_PAD = 12;
const MAX_CANVAS_W = 600;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const BinaryPortrait = ({ onNext }) => {
  const canvasRef = useRef(null);
  const areaRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | drawing | done | error
  const [area, setArea] = useState(null);

  // ---- Remove default page margin / white border ----
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlMargin: html.style.margin,
      htmlBg: html.style.backgroundColor,
      bodyMargin: body.style.margin,
      bodyPadding: body.style.padding,
      bodyBg: body.style.backgroundColor,
    };
    html.style.margin = '0';
    html.style.backgroundColor = '#0a0d14';
    body.style.margin = '0';
    body.style.padding = '0';
    body.style.backgroundColor = '#0a0d14';

    const meta = document.querySelector('meta[name="viewport"]');
    if (meta && !meta.content.includes('viewport-fit')) {
      meta.content = `${meta.content}, viewport-fit=cover`;
    }

    return () => {
      html.style.margin = prev.htmlMargin;
      html.style.backgroundColor = prev.htmlBg;
      body.style.margin = prev.bodyMargin;
      body.style.padding = prev.bodyPadding;
      body.style.backgroundColor = prev.bodyBg;
    };
  }, []);

  // ---- Measure available space ----
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;

    let timer = null;
    const apply = (w, h) => {
      const next = { w: Math.floor(w), h: Math.floor(h) };
      setArea((prev) => {
        if (prev && Math.abs(prev.w - next.w) < 24 && Math.abs(prev.h - next.h) < 60) {
          return prev;
        }
        return next;
      });
    };

    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      clearTimeout(timer);
      timer = setTimeout(() => apply(width, height), area ? 250 : 0);
    });
    ro.observe(el);

    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Main animation ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !area) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    const img = new Image();
    let cancelled = false;
    let raf = null;
    const cleanups = [];

    setStatus('loading');

    img.onload = () => {
      if (cancelled) return;

      // 1. Canvas size
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const maxW = Math.max(120, Math.min(area.w - FRAME_PAD * 2 - 2, MAX_CANVAS_W));
      const maxH = Math.max(120, area.h - FRAME_PAD * 2 - 2);
      const ratio = img.naturalWidth / img.naturalHeight;
      let w = maxW;
      let h = w / ratio;
      if (h > maxH) {
        h = maxH;
        w = h * ratio;
      }
      w = Math.floor(w);
      h = Math.floor(h);

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = `rgb(${BG})`;
      ctx.fillRect(0, 0, w, h);

      // 2. Pixel data
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.drawImage(img, 0, 0, w, h);
      const data = octx.getImageData(0, 0, w, h).data;

      // 2b. AUTO-LEVELS: find the real dark / bright range of this photo
      const hist = new Array(256).fill(0);
      let total = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 30) continue;
        const l = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        hist[l]++;
        total++;
      }
      let lo = 0;
      let hi = 255;
      let acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= total * LOW_PCT) {
          lo = v;
          break;
        }
      }
      acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= total * HIGH_PCT) {
          hi = v;
          break;
        }
      }
      if (hi - lo < 30) {
        lo = Math.max(0, lo - 15);
        hi = Math.min(255, hi + 15);
      }
      const range = hi - lo;

      // stretch one channel: levels -> gamma -> 0..255
      const stretch = (v) => Math.min(255, Math.pow(clamp01((v - lo) / range), GAMMA) * 255 * BOOST);

      // 3. Grid
      const step = Math.max(5, Math.round(w / 85));
      const fontSize = step * 1.2;
      ctx.font = `bold ${fontSize}px "Courier New", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const particles = [];
      const cols = Math.ceil(w / step);

      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const i = (Math.floor(y) * w + Math.floor(x)) * 4;
          if (data[i + 3] < 30) continue;

          let r = stretch(data[i]);
          let g = stretch(data[i + 1]);
          let b = stretch(data[i + 2]);

          const t = (0.299 * r + 0.587 * g + 0.114 * b) / 255; // 0..1 after levels
          if (t < MIN_T) continue; // dark background -> leave empty

          // saturation boost
          const gray = t * 255;
          r = Math.max(0, Math.min(255, gray + (r - gray) * SATURATION)) | 0;
          g = Math.max(0, Math.min(255, gray + (g - gray) * SATURATION)) | 0;
          b = Math.max(0, Math.min(255, gray + (b - gray) * SATURATION)) | 0;

          particles.push({
            tx: x,
            ty: y,
            x,
            y,
            vx: 0,
            vy: 0,
            col: Math.floor(x / step),
            delay: 0,
            land: 0,
            falling: false,
            ch: t > ONE_T ? '1' : '0',
            shown: '0',
            c: `rgb(${r},${g},${b})`,
          });
        }
      }

      // 4. Matrix rain start positions
      const colDelay = Array.from({ length: cols + 1 }, () => Math.random() * 1500);
      const colSpeed = Array.from({ length: cols + 1 }, () => 9 + Math.random() * 7);

      particles.forEach((p) => {
        p.shown = Math.random() < 0.5 ? '0' : '1';
        const sp = colSpeed[p.col];
        p.falling = true;
        p.vy = sp;
        p.x = p.tx;
        p.y = -20;
        p.delay = colDelay[p.col] + (p.ty / sp) * 16.7;
        p.land = p.delay + ((p.ty + 20) / sp) * 16.7;
      });

      const maxLand = particles.reduce((m, p) => Math.max(m, p.land), 0);

      // 5. Mouse / touch
      const mouse = { x: -9999, y: -9999 };
      const onMove = (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * w;
        mouse.y = ((e.clientY - rect.top) / rect.height) * h;
      };
      const onLeave = () => {
        mouse.x = -9999;
        mouse.y = -9999;
      };
      const onDown = (e) => {
        onMove(e);
        const R = Math.max(90, w * 0.3);
        for (const p of particles) {
          if (p.falling) continue;
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < R) {
            const push = (1 - d / R) * 20;
            p.vx += (dx / d) * push;
            p.vy += (dy / d) * push;
          }
        }
      };
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerleave', onLeave);
      canvas.addEventListener('pointerdown', onDown);
      cleanups.push(() => {
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('pointerdown', onDown);
      });

      // 6. Loop
      setStatus('drawing');
      const startTime = performance.now();
      let last = startTime;
      let finished = false;

      const loop = () => {
        if (cancelled) return;

        const t = performance.now();
        const now = t - startTime;
        const dt = Math.min(2, (t - last) / 16.67);
        last = t;

        // trails while the rain falls, then a fully clean frame every time
        // (repeated see-through fades make the letters thick, grey and blurry)
        const fade = now > maxLand + 300 ? 1 : 0.38;
        ctx.fillStyle = `rgba(${BG},${fade})`;
        ctx.fillRect(0, 0, w, h);

        const damp = Math.pow(DAMPING, dt);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          let moving = false;

          if (now >= p.delay) {
            if (p.falling) {
              p.y += p.vy * dt;
              moving = true;
              if (p.y >= p.ty) {
                p.y = p.ty;
                p.falling = false;
                p.vy = 0;
              }
            } else {
              p.vx += (p.tx - p.x) * SPRING * dt;
              p.vy += (p.ty - p.y) * SPRING * dt;

              const dx = p.x - mouse.x;
              const dy = p.y - mouse.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < MOUSE_RADIUS * MOUSE_RADIUS) {
                const d = Math.sqrt(d2) || 1;
                const f = (1 - d / MOUSE_RADIUS) * MOUSE_FORCE;
                p.vx += (dx / d) * f * dt;
                p.vy += (dy / d) * f * dt;
              }

              p.vx *= damp;
              p.vy *= damp;
              p.x += p.vx * dt;
              p.y += p.vy * dt;

              moving = Math.abs(p.vx) + Math.abs(p.vy) > 1.1;
            }
          } else {
            continue;
          }

          if (moving) {
            if (Math.random() < 0.35) p.shown = p.shown === '0' ? '1' : '0';
          } else {
            p.shown = p.ch;
          }

          ctx.fillStyle = moving ? MOVING_COLOR : p.c;
          ctx.fillText(p.shown, p.x, p.y);
        }

        if (!finished && now > maxLand + 1200) {
          finished = true;
          setStatus('done');
        }

        raf = requestAnimationFrame(loop);
      };

      raf = requestAnimationFrame(loop);
    };

    img.onerror = () => {
      if (!cancelled) {
        console.error('Could not load image:', characterImg);
        setStatus('error');
      }
    };

    img.src = characterImg;

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      cleanups.forEach((fn) => fn());
    };
  }, [area]);

  const statusText = {
    loading: 'Loading Image...',
    drawing: 'Compiling Portrait...',
    done: '',
    error: 'Image failed to load.',
  }[status];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: 'radial-gradient(circle at 50% 45%, #1b2a3a 0%, #0a0d14 70%)',
        color: '#fff',
        width: '100%',
        height: '100vh', // fallback
        // eslint-disable-next-line no-dupe-keys
        height: '100dvh',
        padding: 'clamp(10px, 2.5vh, 20px) clamp(10px, 4vw, 24px)',
        paddingBottom: 'max(clamp(10px, 2.5vh, 20px), env(safe-area-inset-bottom))',
        boxSizing: 'border-box',
        overflow: 'hidden',
        fontFamily: '"Segoe UI", sans-serif',
      }}
    >
      <h2
        style={{
          flexShrink: 0,
          margin: '0 0 clamp(8px, 1.5vh, 16px)',
          minHeight: '1.4em',
          letterSpacing: '2px',
          fontSize: 'clamp(14px, 3.5vw, 20px)',
          textAlign: 'center',
          color: '#00ffcc',
          textShadow: '0 0 10px rgba(0, 255, 204, 0.5)',
        }}
      >
        {statusText}
      </h2>

      <div
        ref={areaRef}
        style={{
          flex: '1 1 0',
          minHeight: 0,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: FRAME_PAD,
            borderRadius: 16,
            backgroundColor: `rgb(${BG})`,
            border: '1px solid #3a4a5a',
            boxShadow:
              '0 0 60px rgba(0, 255, 204, 0.35), 0 0 120px rgba(214, 140, 255, 0.2)',
            lineHeight: 0,
          }}
        >
          <canvas
            ref={canvasRef}
            style={{
              display: 'block',
              borderRadius: 8,
              touchAction: 'none',
              cursor: 'crosshair',
            }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (typeof onNext === 'function') onNext();
          else console.warn('BinaryPortrait: onNext prop was not passed by the parent.');
        }}
        style={{
          flexShrink: 0,
          marginTop: 'clamp(10px, 2vh, 24px)',
          padding: 'clamp(10px, 1.8vh, 14px) clamp(22px, 6vw, 32px)',
          borderRadius: 30,
          border: 0,
          background: '#d68cff',
          color: '#2a0a1c',
          fontSize: 'clamp(14px, 3.8vw, 16px)',
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: '0 0 20px rgba(214, 140, 255, 0.45)',
          position: 'relative',
          zIndex: 10,
        }}
      >
        Final Message ❤️
      </button>
    </div>
  );
};

export default BinaryPortrait;