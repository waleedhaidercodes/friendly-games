// Drop-in art and sound. Put files in www/assets/ with the names listed in ASSETS.md.
// Anything missing falls back to the shapes and synth sounds drawn in code, so the game always runs.
import { MANIFEST } from './assets-manifest.js';

const images = new Map();
const sounds = new Map();
let actx = null;

export function audioCtx() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}

export async function loadAssets() {
  // assets/index.json lists the files that exist (run tools/asset-index.mjs after adding art), so nothing 404s.
  let have = [];
  try { const r = await fetch('assets/index.json'); if (r.ok) have = await r.json(); } catch {}
  const has = (f) => have.includes(f);
  const jobs = [];
  for (const key of MANIFEST.images) {
    if (!has(`img/${key}.png`)) continue;
    jobs.push(new Promise((res) => {
      const img = new Image();
      img.onload = () => { images.set(key, img); res(); };
      img.onerror = () => res();
      img.src = `assets/img/${key}.png`;
    }));
  }
  for (const key of MANIFEST.sounds) {
    if (!has(`sfx/${key}.mp3`)) continue;
    jobs.push(fetch(`assets/sfx/${key}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((buf) => {
      if (buf) sounds.set(key, buf);
    }).catch(() => {}));
  }
  return Promise.all(jobs);
}

export const img = (key) => images.get(key) || null;

// Plays a provided sound file if there is one; returns false so the caller can synth a fallback.
const decoded = new Map();
export function playFile(key, vol = 1) {
  const raw = sounds.get(key); if (!raw) return false;
  const a = audioCtx(); if (!a) return true;
  const go = (buf) => { const s = a.createBufferSource(), g = a.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g).connect(a.destination); s.start(); };
  if (decoded.has(key)) go(decoded.get(key));
  else a.decodeAudioData(raw.slice(0)).then((b) => { decoded.set(key, b); go(b); }).catch(() => {});
  return true;
}

// Draw an image centered at (x, y) with size w x h, rotated by angle. Returns false if not loaded.
export function drawImg(g, key, x, y, w, h, angle = 0) {
  const im = img(key); if (!im) return false;
  g.save(); g.translate(x, y); if (angle) g.rotate(angle); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
  return true;
}
