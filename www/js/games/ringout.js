// Ring Out: one-button bumper sumo. Your arrow spins; hold to dash the way it points. Last on the platform wins.
import { drawImg } from '../assets.js';
import { drawSeatPad, sfx, buzz, rand, INK, disc } from '../engine.js';

const SPIN = 3.4;      // rad/s while not holding
const THRUST = 520;    // px/s^2 while holding
const DRAG = 1.6;      // velocity damping per second
const MAXV = 380;

export default {
  id: 'ringout',
  title: 'Ring Out',
  tagline: 'Bump everyone off the platform',
  howTo: 'Your arrow spins on its own. HOLD your button to dash where it points, let go to spin again. Push the others off the edge!',
  barFrac: 0.16,
  targetScore: 3,
  icon: '💥',
  minPlayers: 2,
  bg: '#7fd3ff',
  create(api) {
    const { arena, players } = api;
    const cx = arena.x + arena.w / 2, cy = arena.y + arena.h / 2;
    let R = Math.min(arena.w, arena.h) * 0.44;
    const R0 = R;
    const br = R * 0.11;
    const n = players.length;
    const held = new Array(n).fill(false);
    // seat i sits at bottom (rot 0) or top (rot PI); spread starts around the ring
    const discs = players.map((p, i) => {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / n + (n === 2 ? 0 : Math.PI / 4);
      return {
        x: cx + Math.cos(a) * R * 0.6, y: cy + Math.sin(a) * R * 0.6, vx: 0, vy: 0,
        dir: a + Math.PI, alive: true, fall: 0, r: br, spinSign: i % 2 ? -1 : 1,
        cpuHold: 0, cpuCool: rand(0.2, 0.6),
      };
    });
    let t = 0, ended = false, shake = 0;

    function aliveIdx() { return discs.map((d, i) => (d.alive ? i : -1)).filter((i) => i >= 0); }

    function cpu(i, d, dt) {
      // pick target: nearest alive opponent, but head to the center if close to the edge
      const distC = Math.hypot(d.x - cx, d.y - cy);
      let tx = cx, ty = cy;
      if (distC < R * 0.6) {
        let best = Infinity;
        discs.forEach((o, k) => { if (k !== i && o.alive) { const dd = Math.hypot(o.x - d.x, o.y - d.y); if (dd < best) { best = dd; tx = o.x; ty = o.y; } } });
      }
      const want = Math.atan2(ty - d.y, tx - d.x);
      let diff = Math.atan2(Math.sin(want - d.dir), Math.cos(want - d.dir));
      if (d.cpuHold > 0) { d.cpuHold -= dt; held[i] = true; if (d.cpuHold <= 0) { held[i] = false; d.cpuCool = rand(0.15, 0.5); } return; }
      d.cpuCool -= dt;
      if (d.cpuCool <= 0 && Math.abs(diff) < 0.35) { d.cpuHold = rand(0.35, 0.8); held[i] = true; }
    }

    return {
      update(dt) {
        t += dt;
        if (t > 15) R = Math.max(R0 * 0.45, R - dt * R0 * 0.03); // platform shrinks over time
        discs.forEach((d, i) => {
          if (!d.alive) { d.fall += dt; return; }
          if (players[i].cpu) cpu(i, d, dt);
          if (held[i]) {
            d.vx += Math.cos(d.dir) * THRUST * dt; d.vy += Math.sin(d.dir) * THRUST * dt;
          } else d.dir += SPIN * d.spinSign * dt;
          const k = Math.exp(-DRAG * dt); d.vx *= k; d.vy *= k;
          const sp = Math.hypot(d.vx, d.vy); if (sp > MAXV) { d.vx *= MAXV / sp; d.vy *= MAXV / sp; }
          d.x += d.vx * dt; d.y += d.vy * dt;
        });
        // collisions (equal mass, elastic with a bit of extra punch)
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
          const A = discs[a], B = discs[b];
          if (!A.alive || !B.alive) continue;
          const dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy), min = A.r + B.r;
          if (dist > 0 && dist < min) {
            const nx = dx / dist, ny = dy / dist, over = (min - dist) / 2;
            A.x -= nx * over; A.y -= ny * over; B.x += nx * over; B.y += ny * over;
            const rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
            if (rel > 0) {
              const j = rel * 1.25;
              A.vx -= j * nx; A.vy -= j * ny; B.vx += j * nx; B.vy += j * ny;
              if (rel > 60) { sfx.hit(); buzz(25); shake = Math.min(8, rel / 40); }
            }
          }
        }
        discs.forEach((d, i) => {
          if (d.alive && Math.hypot(d.x - cx, d.y - cy) > R) { d.alive = false; held[i] = false; sfx.out(); buzz(90); }
        });
        shake = Math.max(0, shake - dt * 30);
        const alive = aliveIdx();
        if (!ended && (alive.length <= 1 && n > 1 || alive.length === 0)) {
          ended = true; api.endRound(alive.length === 1 ? alive[0] : -1);
        }
      },
      updateAfter(dt) { discs.forEach((d) => { if (!d.alive) d.fall += dt; }); },
      down(seat) { held[seat.index] = true; sfx.press(); },
      up(seat) { held[seat.index] = false; },
      render(g) {
        g.save();
        if (shake) g.translate(rand(-shake, shake), rand(-shake, shake));
        // platform: wooden drum floating on water
        g.beginPath(); g.ellipse(cx, cy + 14, R + 6, R + 6, 0, 0, Math.PI * 2); g.fillStyle = '#4aa8d8'; g.fill();
        if (!drawImg(g, 'ring_platform', cx, cy, R * 2, R * 2)) {
        disc(g, cx, cy + 10, R, '#b86b3a', 4);
        disc(g, cx, cy, R, t > 15 ? '#ffd0a0' : '#ffdcb0', 4);
        }
        g.beginPath(); g.arc(cx, cy, R * 0.55, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = 'rgba(184,107,58,0.35)'; g.stroke();
        g.beginPath(); g.arc(cx, cy, R * 0.15, 0, Math.PI * 2); g.fillStyle = 'rgba(184,107,58,0.25)'; g.fill();
        // discs
        discs.forEach((d, i) => {
          const p = players[i];
          let s = 1;
          if (!d.alive) { s = Math.max(0, 1 - d.fall * 1.8); if (s <= 0) return; }
          g.save(); g.translate(d.x, d.y); g.scale(s, s);
          if (!drawImg(g, `bumper_${i + 1}`, 0, 0, d.r * 2.2, d.r * 2.2, d.dir + Math.PI / 2)) {
            disc(g, 0, 5, d.r, INK, 0);
            disc(g, 0, 0, d.r, p.color.main, 3);
            disc(g, -d.r * 0.3, -d.r * 0.3, d.r * 0.25, 'rgba(255,255,255,0.45)', 0);
          }
          // direction arrow
          g.rotate(d.dir);
          g.beginPath(); g.moveTo(d.r + 14, 0); g.lineTo(d.r + 2, -8); g.lineTo(d.r + 2, 8); g.closePath();
          g.fillStyle = held[i] ? '#fff' : p.color.main; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
          if (held[i] && d.alive) { g.beginPath(); g.moveTo(-d.r, -5); g.lineTo(-d.r - rand(10, 20), 0); g.lineTo(-d.r, 5); g.fillStyle = '#ffd75a'; g.fill(); }
          g.restore();
        });
        g.restore();
        api.seats.forEach((s, i) => drawSeatPad(g, s, players[i], {
          pressed: held[i], dim: !discs[i].alive, sub: discs[i].alive ? 'HOLD to dash' : 'Out!',
        }));
      },
    };
  },
};
