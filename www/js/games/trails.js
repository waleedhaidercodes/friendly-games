// Neon Trails: light-cycle survival. Tap the left or right half of your pad to turn. Don't hit any trail.
import { inSeat, chunk, text, sfx, buzz, INK } from '../engine.js';

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // up right down left

export default {
  id: 'trails',
  title: 'Neon Trails',
  tagline: 'Last line glowing wins',
  howTo: 'You always move forward. Tap the LEFT half of your pad to turn left, RIGHT half to turn right. Hitting a wall or any trail is game over.',
  barFrac: 0.16,
  targetScore: 3,
  icon: '〰️',
  minPlayers: 2,
  bg: '#263042',
  create(api) {
    const { arena, players, seats } = api;
    const cols = 32, cell = arena.w / cols, rows = Math.floor(arena.h / cell);
    const ox = arena.x, oy = arena.y + (arena.h - rows * cell) / 2;
    const grid = new Int8Array(cols * rows).fill(-1);
    const n = players.length;
    const bikes = players.map((p, i) => {
      const s = seats[i];
      const col = Math.floor(((s.x + s.w / 2) - ox) / cell);
      const up = s.y > api.H / 2;
      const b = { x: col, y: up ? rows - 3 : 2, d: up ? 0 : 2, alive: true, queue: [], flash: [0, 0] };
      grid[b.y * cols + b.x] = i;
      return b;
    });
    let acc = 0, speed = 9, ended = false, t = 0;

    const free = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && grid[y * cols + x] < 0;
    function space(x, y, limit = 80) {
      if (!free(x, y)) return 0;
      const seen = new Set([y * cols + x]), q = [[x, y]];
      while (q.length && seen.size < limit) {
        const [cx, cy] = q.shift();
        for (const [dx, dy] of DIRS) {
          const nx = cx + dx, ny = cy + dy, k = ny * cols + nx;
          if (free(nx, ny) && !seen.has(k)) { seen.add(k); q.push([nx, ny]); }
        }
      }
      return seen.size;
    }
    function cpuThink(b) {
      const opts = [0, -1, 1].map((turn) => {
        const d = (b.d + turn + 4) % 4, [dx, dy] = DIRS[d];
        let score = space(b.x + dx, b.y + dy);
        if (turn === 0) score += 3; // prefer going straight
        score += Math.random() * 4;
        return { d, score };
      });
      opts.sort((a, c) => c.score - a.score);
      b.d = opts[0].d;
    }

    function step() {
      // compute next cells, then resolve (simultaneous moves)
      const next = bikes.map((b, i) => {
        if (!b.alive) return null;
        if (players[i].cpu) cpuThink(b);
        else if (b.queue.length) b.d = (b.d + b.queue.shift() + 4) % 4;
        const [dx, dy] = DIRS[b.d];
        return { x: b.x + dx, y: b.y + dy };
      });
      const dead = new Set();
      next.forEach((p, i) => {
        if (!p) return;
        if (!free(p.x, p.y)) dead.add(i);
        next.forEach((q, j) => { if (q && j !== i && q.x === p.x && q.y === p.y) dead.add(i); });
      });
      next.forEach((p, i) => {
        if (!p) return;
        const b = bikes[i];
        if (dead.has(i)) { b.alive = false; sfx.out(); buzz(90); return; }
        b.x = p.x; b.y = p.y; grid[p.y * cols + p.x] = i;
      });
    }

    return {
      update(dt) {
        t += dt; speed = Math.min(16, 9 + t * 0.25);
        acc += dt;
        while (acc >= 1 / speed) { acc -= 1 / speed; step(); }
        bikes.forEach((b) => { b.flash = b.flash.map((f) => Math.max(0, f - dt * 4)); });
        const alive = bikes.map((b, i) => (b.alive ? i : -1)).filter((i) => i >= 0);
        if (!ended && ((n > 1 && alive.length <= 1) || alive.length === 0)) {
          ended = true; api.endRound(alive.length === 1 ? alive[0] : -1);
        }
      },
      down(seat, local) {
        const b = bikes[seat.index]; if (!b.alive) return;
        const turn = local.u < 0.5 ? -1 : 1;
        if (b.queue.length < 2) b.queue.push(turn);
        b.flash[turn < 0 ? 0 : 1] = 1; sfx.press();
      },
      render(g) {
        g.fillStyle = '#0b0d14'; g.fillRect(ox, oy, cols * cell, rows * cell);
        g.strokeStyle = 'rgba(120,140,255,0.06)'; g.lineWidth = 1;
        g.beginPath();
        for (let x = 0; x <= cols; x += 2) { g.moveTo(ox + x * cell, oy); g.lineTo(ox + x * cell, oy + rows * cell); }
        for (let y = 0; y <= rows; y += 2) { g.moveTo(ox, oy + y * cell); g.lineTo(ox + cols * cell, oy + y * cell); }
        g.stroke();
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const o = grid[y * cols + x]; if (o < 0) continue;
          g.fillStyle = bikes[o].alive ? players[o].color.main : players[o].color.dark;
          g.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
        }
        bikes.forEach((b, i) => {
          if (!b.alive) return;
          g.save(); g.shadowColor = players[i].color.main; g.shadowBlur = 16;
          g.fillStyle = '#fff'; g.fillRect(ox + b.x * cell, oy + b.y * cell, cell, cell); g.restore();
        });
        g.strokeStyle = '#3b4160'; g.lineWidth = 2; g.strokeRect(ox, oy, cols * cell, rows * cell);
        seats.forEach((s, i) => inSeat(g, s, (g, w, h) => {
          const p = players[i], b = bikes[i], pad = 6;
          g.globalAlpha = b.alive ? 1 : 0.3;
          [0, 1].forEach((side) => {
            const pr = b.flash[side] > 0;
            chunk(g, pad + side * w / 2, pad, w / 2 - pad * 1.5, h - pad * 2, 16, p.color.main, { pressed: pr });
            text(g, side ? '↻' : '↺', side ? w * 0.75 : w * 0.25, h / 2 - 2 + (pr ? 3 : 0), Math.min(34, h * 0.4), '#fff', 'center', 800, 5);
          });
          g.globalAlpha = 1;
          if (!b.alive) text(g, 'Crashed', w / 2, h / 2, 18, '#fff');
        }));
      },
    };
  },
};
