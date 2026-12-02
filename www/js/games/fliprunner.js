// Flip Runner: auto-runner. Tap to flip gravity between floor and ceiling and dodge the spikes.
// Solo: score is distance. 2-4 players: everyone gets a lane with the same course; last runner standing wins.
import { drawSeatPad, sfx, buzz, rand, INK, text, chunk } from '../engine.js';
import { drawImg } from '../assets.js';

export default {
  id: 'fliprunner',
  title: 'Flip Runner',
  tagline: 'Flip gravity, dodge spikes',
  howTo: 'You run on your own. Tap (or press your key) to flip between the floor and the ceiling. Don\'t touch the spikes!',
  icon: '🏃',
  minPlayers: 1, maxPlayers: 4,
  barFrac: 0.14,
  targetScore: 3,
  tapAnywhere: true,
  bg: '#ffe7a8',
  create(api) {
    const { players } = api;
    const n = players.length;
    let A = api.arena, laneH, size, runX;
    const lanes = players.map(() => ({ y: 0, side: 0, vy: 0, alive: true, deadT: 0, squash: 0 }));
    // one shared course so lanes are fair
    const course = [];
    let courseEnd = 0;
    let dist = 0, speed = 0, t = 0, ended = false;
    const cpuReact = players.map(() => rand(0.75, 1.1));

    function layout(a) {
      A = { ...a.arena }; laneH = Math.min(A.h / n, a.W * 0.95); A.y += (A.h - laneH * n) / 2; A.h = laneH * n; size = Math.max(18, Math.min(laneH * 0.2, 40)); runX = a.W * 0.22;
    }
    layout(api);
    lanes.forEach((l) => (l.y = 1));
    const spikeH = () => laneH * 0.3;

    function extend() {
      while (courseEnd < dist + api.W * 2) {
        const gap = api.W * rand(0.42, 0.75) * (1 + Math.min(1, t / 60) * 0.2);
        courseEnd += gap;
        const side = Math.random() < 0.5 ? 0 : 1;
        const w = api.W * rand(0.07, 0.16);
        course.push({ x: courseEnd, side, w });
        if (Math.random() < 0.25 && t > 8) course.push({ x: courseEnd + w + api.W * 0.28, side: 1 - side, w: api.W * 0.08 });
      }
      while (course.length && course[0].x + course[0].w < dist - api.W) course.shift();
    }
    extend();

    function flip(i) {
      const l = lanes[i];
      if (!l.alive) return;
      l.side = 1 - l.side; sfx.whoosh(); buzz(10);
    }
    // lanes stacked in the same order as the seats (top seats -> top lanes) so each player's lane is next to their button
    const order = () => api.seats.map((s, i) => i).sort((a, b) => api.seats[a].y - api.seats[b].y || api.seats[a].x - api.seats[b].x);
    let laneOf = []; order().forEach((pi, k) => (laneOf[pi] = k));
    function laneTop(i) { return A.y + laneOf[i] * laneH; }
    // runner y as 0 (floor) .. 1 (ceiling) mapped to pixel position
    function runnerY(i) {
      const l = lanes[i], top = laneTop(i), floorY = top + laneH - 10 - size / 2, ceilY = top + 10 + size / 2;
      return floorY + (ceilY - floorY) * l.y;
    }

    return {
      resize: layout,
      update(dt) {
        t += dt;
        speed = api.W * (0.55 + Math.min(0.75, t * 0.018));
        dist += speed * dt;
        extend();
        lanes.forEach((l, i) => {
          if (!l.alive) { l.deadT += dt; return; }
          const target = l.side;
          const v = 5.5;
          l.y += Math.sign(target - l.y) * Math.min(Math.abs(target - l.y), v * dt);
          if (players[i].cpu) {
            // flip when a spike on our side is coming up
            const look = speed * 0.32 * cpuReact[i];
            const onSide = l.y === l.side;
            const next = course.find((o) => o.x + o.w > dist + runX - size && o.x < dist + runX + look + size);
            if (onSide && next && next.side === l.side && Math.random() < 0.9) flip(i);
          }
          // collision with spikes
          const ry = runnerY(i), sh = spikeH(), top = laneTop(i);
          for (const o of course) {
            const x0 = o.x - dist, x1 = x0 + o.w;
            if (runX + size * 0.4 < x0 || runX - size * 0.4 > x1) continue;
            const hitFloor = o.side === 0 && ry + size * 0.4 > top + laneH - 10 - sh;
            const hitCeil = o.side === 1 && ry - size * 0.4 < top + 10 + sh;
            if (hitFloor || hitCeil) { l.alive = false; sfx.out(); buzz(90); break; }
          }
        });
        const alive = lanes.map((l, i) => (l.alive ? i : -1)).filter((i) => i >= 0);
        if (!ended) {
          if (api.solo && alive.length === 0) { ended = true; api.finish(Math.floor(dist / (api.W * 0.1))); }
          else if (!api.solo && alive.length <= 1) { ended = true; api.endRound(alive.length ? alive[0] : -1); }
        }
      },
      updateAfter(dt) { lanes.forEach((l) => { if (!l.alive) l.deadT += dt; }); },
      down(seat) { flip(seat.index); },
      render(g) {
        lanes.forEach((l, i) => {
          const top = laneTop(i), p = players[i];
          // sky
          g.fillStyle = i % 2 ? '#c9ecff' : '#bfe8ff'; g.fillRect(0, top, api.W, laneH);
          // parallax hills
          g.fillStyle = 'rgba(255,255,255,0.6)';
          for (let k = 0; k < 4; k++) {
            const hx = ((k * api.W * 0.4 - dist * 0.2) % (api.W * 1.6) + api.W * 1.6) % (api.W * 1.6) - api.W * 0.3;
            g.beginPath(); g.ellipse(hx, top + laneH * 0.55, api.W * 0.18, laneH * 0.12, 0, 0, Math.PI * 2); g.fill();
          }
          // floor and ceiling
          g.fillStyle = p.color.main; g.fillRect(0, top + laneH - 10, api.W, 10); g.fillRect(0, top, api.W, 10);
          g.fillStyle = INK; g.fillRect(0, top + laneH - 12, api.W, 3); g.fillRect(0, top + 9, api.W, 3);
          // spikes
          const sh = spikeH();
          for (const o of course) {
            const x0 = o.x - dist; if (x0 > api.W || x0 + o.w < 0) continue;
            const cnt = Math.max(1, Math.round(o.w / 18)), sw = o.w / cnt;
            for (let k = 0; k < cnt; k++) {
              const bx = x0 + k * sw;
              const base = o.side === 0 ? top + laneH - 10 : top + 10, tip = o.side === 0 ? base - sh : base + sh;
              if (drawImg(g, 'flip_spike', bx + sw / 2, (base + tip) / 2, sw, sh, o.side ? Math.PI : 0)) continue;
              g.beginPath(); g.moveTo(bx, base); g.lineTo(bx + sw / 2, tip); g.lineTo(bx + sw, base); g.closePath();
              g.fillStyle = '#e8ecf3'; g.fill(); g.lineWidth = 2.5; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
            }
          }
          // runner
          const ry = runnerY(i);
          g.save(); g.translate(runX, ry);
          if (!l.alive) { g.rotate(l.deadT * 8); g.globalAlpha = Math.max(0, 1 - l.deadT); }
          if (l.y > 0.5) g.scale(1, -1);
          if (!drawImg(g, `runner_${i + 1}`, 0, 0, size, size)) {
            chunk(g, -size / 2, -size / 2, size, size, size * 0.28, p.color.main, { depth: 4, lw: 2.5 });
            g.fillStyle = '#fff'; g.beginPath(); g.arc(size * 0.12, -size * 0.12, size * 0.14, 0, 7); g.arc(size * 0.34, -size * 0.12, size * 0.11, 0, 7); g.fill();
            g.fillStyle = INK; g.beginPath(); g.arc(size * 0.16, -size * 0.1, size * 0.06, 0, 7); g.arc(size * 0.36, -size * 0.1, size * 0.05, 0, 7); g.fill();
          }
          g.restore();
          if (n > 1) { g.fillStyle = INK; g.fillRect(0, top + laneH - 1, api.W, 2); }
        });
        if (api.solo) {
          const m = Math.floor(dist / (api.W * 0.1));
          text(g, `${m} m`, api.W - 20, A.y + 40, 30, '#fff', 'right', 800, 6);
        }
        api.seats.forEach((s, i) => drawSeatPad(g, s, players[i], { dim: !lanes[i].alive, sub: lanes[i].alive ? 'TAP to flip' : 'Out!' }));
      },
    };
  },
};
