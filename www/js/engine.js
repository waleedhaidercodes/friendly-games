// Core engine: canvas, seats (touch zones / keyboard keys), sound, round and match flow.
import { audioCtx, playFile } from './assets.js';

// Player colors: bright, flat, cartoon. `ink` is the outline color used everywhere.
export const INK = '#263042';
export const COLORS = [
  { name: 'Red', main: '#ff4f5e', dark: '#c92f3e', light: '#ffd3d7' },
  { name: 'Blue', main: '#2f9bff', dark: '#1a6fc4', light: '#cfe7ff' },
  { name: 'Green', main: '#3fcf5e', dark: '#25963d', light: '#d2f5da' },
  { name: 'Yellow', main: '#ffc21a', dark: '#d39400', light: '#fff0c2' },
];

// Keyboard: two keys per player. Either key works as the one-button "action"; left/right matter in turning games.
export const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], extra: ['Space', 'KeyW', 'KeyS'], hint: 'A · D' },
  { left: ['ArrowLeft'], right: ['ArrowRight'], extra: ['ArrowUp', 'ArrowDown', 'Enter'], hint: '← · →' },
  { left: ['KeyJ'], right: ['KeyL'], extra: ['KeyI', 'KeyK'], hint: 'J · L' },
  { left: ['Numpad4', 'KeyV'], right: ['Numpad6', 'KeyN'], extra: ['Numpad8', 'Numpad5', 'KeyB'], hint: 'V · N' },
];
export const isTouch = () => matchMedia('(pointer: coarse)').matches || matchMedia('(hover: none)').matches;

// ---------- Sound ----------
export const settings = { sound: true, haptics: true };
export const audio = audioCtx;
export function beep(freq = 440, dur = 0.1, type = 'square', vol = 0.15, slide = 0) {
  if (!settings.sound) return;
  const a = audioCtx(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur + 0.02);
}
const synth = {
  tick: () => beep(660, 0.08, 'square', 0.12),
  go: () => beep(990, 0.25, 'square', 0.15),
  press: () => beep(320, 0.05, 'triangle', 0.1),
  hit: () => beep(180, 0.12, 'sawtooth', 0.12, -80),
  out: () => beep(400, 0.4, 'sawtooth', 0.12, -330),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.18, 'square', 0.12), i * 110)); },
  bad: () => beep(140, 0.3, 'square', 0.15, -60),
  point: () => beep(880, 0.08, 'triangle', 0.12, 300),
  whoosh: () => beep(500, 0.12, 'triangle', 0.08, 500),
  thunk: () => beep(150, 0.08, 'square', 0.18, -60),
};
// sfx.x() plays assets/sfx/x.mp3 if provided, otherwise the synth version.
export const sfx = new Proxy({}, {
  get: (_, k) => () => { if (!settings.sound) return; if (!playFile(String(k))) synth[k] && synth[k](); },
});
export function buzz(ms = 20) { if (settings.haptics && navigator.vibrate) navigator.vibrate(ms); }

// ---------- Seats ----------
// 1-2 players: P1 full bottom bar, P2 full top bar. 3-4: bottom-left P1, top-right P2, bottom-right P3, top-left P4.
// On phones the top bars are rotated 180° for the people sitting opposite; with a keyboard everything stays upright.
export function layoutSeats(n, W, H, barFrac = 0.16, upright = false) {
  const bh = Math.round(H * barFrac);
  const seats = [];
  const bottom = (x, w) => ({ x, y: H - bh, w, h: bh, rot: 0 });
  const top = (x, w) => ({ x, y: 0, w, h: bh, rot: upright ? 0 : Math.PI });
  if (n <= 2) {
    seats.push(bottom(0, W));
    if (n === 2) seats.push(top(0, W));
  } else {
    const hw = W / 2;
    seats.push(bottom(0, hw), top(hw, hw), bottom(hw, hw));
    if (n === 4) seats.push(top(0, hw));
  }
  seats.forEach((s, i) => (s.index = i));
  const topH = n >= 2 ? bh : 0;
  return { seats, arena: { x: 0, y: topH, w: W, h: H - bh - topH } };
}

export function seatLocal(seat, x, y) {
  let u = (x - seat.x) / seat.w, v = (y - seat.y) / seat.h;
  if (seat.rot) { u = 1 - u; v = 1 - v; }
  return { u, v };
}
export function seatAt(seats, x, y) {
  for (const s of seats) if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) return s;
  return null;
}
export function inSeat(g, seat, fn) {
  g.save();
  g.translate(seat.x + seat.w / 2, seat.y + seat.h / 2);
  g.rotate(seat.rot);
  g.translate(-seat.w / 2, -seat.h / 2);
  fn(g, seat.w, seat.h);
  g.restore();
}

// ---------- Drawing helpers (flat cartoon: bold fills, thick ink outlines, offset "sticker" shadow) ----------
export const FONT = '"Baloo 2", "Fredoka", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export function text(g, str, x, y, size = 24, color = '#fff', align = 'center', weight = 800, outline = 0) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (outline) { g.lineJoin = 'round'; g.lineWidth = outline; g.strokeStyle = INK; g.strokeText(str, x, y); }
  g.fillStyle = color; g.fillText(str, x, y);
}
export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
}
// A chunky button/card: shadow block offset down, fill, ink outline.
export function chunk(g, x, y, w, h, r, fill, { pressed = false, lw = 3, depth = 5 } = {}) {
  const d = pressed ? 1 : depth;
  roundRect(g, x, y + d, w, h - d, r); g.fillStyle = INK; g.fill();
  roundRect(g, x, y + (pressed ? depth - 1 : 0), w, h - depth, r); g.fillStyle = fill; g.fill();
  g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
}
export function disc(g, x, y, r, fill, lw = 3) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
}

export function drawSeatPad(g, seat, player, { pressed = false, label = '', sub = '', dim = false } = {}) {
  inSeat(g, seat, (g, w, h) => {
    const pad = 8;
    g.globalAlpha = dim ? 0.35 : 1;
    chunk(g, pad, pad, w - pad * 2, h - pad * 2, 18, player.color.main, { pressed });
    g.globalAlpha = 1;
    const dy = pressed ? 3 : 0;
    text(g, label || player.label, w / 2, h / 2 - (sub ? 12 : 2) + dy, Math.min(28, h * 0.28), '#fff', 'center', 800, 5);
    if (sub) text(g, sub, w / 2, h / 2 + 16 + dy, Math.min(15, h * 0.15), INK, 'center', 700);
    if (player.keys && !player.cpu) text(g, player.keys, w - 22, h - 24 + dy, 12, INK, 'right', 700);
  });
}

// ---------- Match runner ----------
// Game module: { id, title, tagline, howTo, icon, minPlayers, maxPlayers, barFrac, targetScore, solo, bg, create(api) }
// create() returns { update(dt), render(g, state), down(seat, local), up(seat, local), start?, resize? }.
// Party games call api.endRound(winnerIndex | -1). Solo runs call api.finish(score).
export class Match {
  constructor(canvas, game, players, onExit) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    this.game = game; this.players = players; this.onExit = onExit;
    this.solo = players.length === 1;
    this.upright = !isTouch();
    players.forEach((p, i) => { p.keys = this.upright ? KEYS[i].hint : ''; });
    this.scores = players.map(() => 0);
    this.target = game.targetScore || 3;
    this.touches = new Map();
    this.keysDown = new Set();
    this.resize();
    this._onResize = () => this.resize();
    this._down = (e) => this.pointer(e, true);
    this._up = (e) => this.pointer(e, false);
    this._kd = (e) => this.key(e, true);
    this._ku = (e) => this.key(e, false);
    window.addEventListener('resize', this._onResize);
    canvas.addEventListener('pointerdown', this._down);
    canvas.addEventListener('pointerup', this._up);
    canvas.addEventListener('pointercancel', this._up);
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
    this.newRound();
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // keep a portrait play area; on wide screens it sits centered
    this.H = window.innerHeight; this.W = Math.min(window.innerWidth, Math.round(this.H * 0.62));
    this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
    this.canvas.width = this.W * dpr; this.canvas.height = this.H * dpr;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const L = layoutSeats(this.players.length, this.W, this.H, this.game.barFrac, this.upright);
    this.seats = L.seats; this.arena = L.arena;
    if (this.round && this.round.resize) this.round.resize(this.api());
  }
  api() {
    return {
      W: this.W, H: this.H, seats: this.seats, arena: this.arena, players: this.players, solo: this.solo,
      scores: this.scores, upright: this.upright,
      endRound: (w) => this.endRound(w), finish: (score) => this.finish(score),
    };
  }
  newRound() {
    this.round = this.game.create(this.api());
    this.state = 'countdown'; this.t = 0; this.lastCount = 4;
    this.touches.clear();
  }
  endRound(winner) {
    if (this.state !== 'play') return;
    this.state = 'roundover'; this.t = 0; this.roundWinner = winner;
    if (winner >= 0) { this.scores[winner]++; sfx.win(); buzz(60); } else sfx.bad();
    if (winner >= 0 && this.scores[winner] >= this.target) this.matchWinner = winner;
  }
  finish(score) {
    if (this.state !== 'play') return;
    const key = `fg-best-${this.game.id}`;
    let best = 0; try { best = +localStorage.getItem(key) || 0; } catch {}
    this.newBest = score > best;
    if (this.newBest) { best = score; try { localStorage.setItem(key, String(score)); } catch {} }
    this.soloScore = score; this.best = best;
    this.state = 'roundover'; this.t = 0; this.soloOver = true;
    sfx.out(); buzz(80);
  }
  route(seat, local, isDown) {
    if (this.state !== 'play') return;
    if (isDown) { this.round.down && this.round.down(seat, local); }
    else this.round.up && this.round.up(seat, local);
  }
  pointer(e, isDown) {
    e.preventDefault();
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (isDown) {
      audioCtx();
      if (this.state === 'matchover' && this.t > 0.6) return this.endMenu(x, y);
      if (this.isExitHit(x, y)) return this.exit();
      let seat = seatAt(this.seats, x, y);
      if (!seat && this.solo && this.game.tapAnywhere) seat = this.seats[0];
      if (!seat || this.players[seat.index].cpu) return;
      this.touches.set(e.pointerId, seat.index);
      const local = seatAt(this.seats, x, y) ? seatLocal(seat, x, y) : { u: x / this.W, v: 1 };
      this.route(seat, local, true);
    } else {
      const si = this.touches.get(e.pointerId);
      this.touches.delete(e.pointerId);
      if (si === undefined) return;
      this.route(this.seats[si], seatLocal(this.seats[si], x, y), false);
    }
  }
  key(e, isDown) {
    if (e.code === 'Escape' && isDown) return this.exit();
    if (this.state === 'matchover' && isDown && (e.code === 'Enter' || e.code === 'Space') && this.t > 0.6) return this.rematch();
    for (let i = 0; i < this.players.length; i++) {
      const k = KEYS[i];
      const side = k.left.includes(e.code) ? 0.25 : k.right.includes(e.code) ? 0.75 : k.extra.includes(e.code) ? 0.5 : null;
      if (side === null || this.players[i].cpu) continue;
      e.preventDefault();
      if (isDown && e.repeat) return;
      if (isDown) { this.keysDown.add(e.code); audioCtx(); } else this.keysDown.delete(e.code);
      this.route(this.seats[i], { u: side, v: 0.5 }, isDown);
      return;
    }
  }
  exitRect() { return { x: 8, y: this.H / 2 - 22, w: 44, h: 44 }; }
  isExitHit(x, y) { const r = this.exitRect(); return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }
  btnRow() { return { y: this.H / 2 + 70, h: 62 }; }
  endMenu(x, y) {
    const r = this.btnRow();
    if (y > r.y && y < r.y + r.h) { if (x < this.W / 2) this.rematch(); else this.exit(); }
  }
  rematch() { this.scores.fill(0); this.matchWinner = undefined; this.soloOver = false; this.newRound(); }
  exit() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    this.canvas.removeEventListener('pointerdown', this._down);
    this.canvas.removeEventListener('pointerup', this._up);
    this.canvas.removeEventListener('pointercancel', this._up);
    this.onExit(this.scores);
  }
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.t += dt;
    if (this.state === 'countdown') {
      const n = 3 - Math.floor(this.t / 0.6);
      if (n !== this.lastCount && n > 0) { this.lastCount = n; sfx.tick(); }
      if (this.t >= 1.8) { this.state = 'play'; this.t = 0; sfx.go(); if (this.round.start) this.round.start(); }
    } else if (this.state === 'play') {
      this.round.update(dt);
    } else if (this.state === 'roundover') {
      if (this.round.updateAfter) this.round.updateAfter(dt);
      if (this.t > (this.soloOver ? 1 : 2)) {
        if (this.matchWinner !== undefined || this.soloOver) { this.state = 'matchover'; this.t = 0; }
        else this.newRound();
      }
    }
    this.render();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  render() {
    const g = this.g;
    g.fillStyle = this.game.bg || '#bfe8ff'; g.fillRect(0, 0, this.W, this.H);
    this.round.render(g, this.state);
    if (!this.solo) this.seats.forEach((s, i) => inSeat(g, s, (g) => {
      for (let k = 0; k < this.target; k++) disc(g, 24 + k * 18, 24, 6, k < this.scores[i] ? '#fff' : 'rgba(38,48,66,0.25)', 2);
      if (this.players[i].cpu) text(g, 'CPU', s.w - 30, 24, 13, '#fff', 'center', 800, 3);
    }));
    const r = this.exitRect();
    chunk(g, r.x, r.y, r.w, r.h, 12, '#fff', { depth: 4 });
    text(g, '✕', r.x + r.w / 2, r.y + r.h / 2 - 1, 20, INK);

    const cx = this.W / 2, cy = this.H / 2;
    if (this.state === 'countdown') {
      const n = Math.max(1, 3 - Math.floor(this.t / 0.6));
      this.both(g, cx, cy, (g) => text(g, String(n), 0, 0, 96, '#fff', 'center', 800, 10));
    } else if (this.state === 'roundover' && !this.soloOver) {
      const w = this.roundWinner;
      this.banner(g, w >= 0 ? this.players[w].color.main : '#9aa3b5');
      this.both(g, cx, cy, (g) => text(g, w >= 0 ? `${this.players[w].label} wins the round!` : 'Draw!', 0, 0, 28, '#fff', 'center', 800, 6));
    } else if (this.state === 'roundover' && this.soloOver) {
      this.banner(g, COLORS[0].main);
      text(g, 'Game over', cx, cy, 34, '#fff', 'center', 800, 7);
    } else if (this.state === 'matchover') {
      g.globalAlpha = 0.55; g.fillStyle = INK; g.fillRect(0, 0, this.W, this.H); g.globalAlpha = 1;
      const cardW = Math.min(this.W - 40, 340);
      chunk(g, cx - cardW / 2, cy - 150, cardW, 300, 26, '#fff', { depth: 8 });
      if (this.soloOver) {
        text(g, this.newBest ? 'New best!' : 'Score', cx, cy - 104, 26, this.newBest ? COLORS[3].dark : INK);
        text(g, String(this.soloScore), cx, cy - 40, 72, COLORS[1].main, 'center', 800, 8);
        text(g, `Best ${this.best}`, cx, cy + 28, 20, INK, 'center', 700);
      } else {
        const p = this.players[this.matchWinner];
        this.both(g, cx, cy - 50, (g) => { text(g, '🏆', 0, -40, 54); text(g, `${p.label} wins!`, 0, 30, 36, p.color.main, 'center', 800, 7); });
      }
      const b = this.btnRow(), bw = cardW / 2 - 18;
      chunk(g, cx - cardW / 2 + 12, b.y, bw, b.h, 16, COLORS[2].main);
      chunk(g, cx + 6, b.y, bw, b.h, 16, '#e8ecf3');
      text(g, this.soloOver ? 'Retry' : 'Rematch', cx - cardW / 2 + 12 + bw / 2, b.y + b.h / 2 - 3, 22, '#fff', 'center', 800, 5);
      text(g, 'Menu', cx + 6 + bw / 2, b.y + b.h / 2 - 3, 22, INK);
    }
  }
  banner(g, color) {
    g.globalAlpha = 0.35; g.fillStyle = INK; g.fillRect(0, 0, this.W, this.H); g.globalAlpha = 1;
    const y = this.H / 2 - 60;
    g.fillStyle = INK; g.fillRect(0, y + 6, this.W, 120);
    g.fillStyle = color; g.fillRect(0, y, this.W, 120);
  }
  both(g, cx, cy, fn) {
    const flipped = this.seats.some((s) => s.rot);
    g.save(); g.translate(cx, cy + (flipped ? 30 : 0)); if (flipped) g.scale(0.7, 0.7); fn(g); g.restore();
    if (flipped) { g.save(); g.translate(cx, cy - 30); g.rotate(Math.PI); g.scale(0.7, 0.7); fn(g); g.restore(); }
  }
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
