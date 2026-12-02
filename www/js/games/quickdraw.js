// Quick Draw: wait for the green star, then tap your zone first. Tap early or on a decoy and you're out.
import { inSeat, chunk, text, rand, sfx, buzz, INK } from '../engine.js';

export default {
  id: 'quickdraw',
  title: 'Quick Draw',
  tagline: 'Fastest finger wins',
  howTo: 'Wait for the GREEN star, then tap your zone. Tapping early or on a red shape knocks you out of the round.',
  barFrac: 0.5,
  targetScore: 5,
  icon: '⚡',
  minPlayers: 2,
  bg: '#ffe7a8',
  create(api) {
    const n = api.players.length;
    const out = new Array(n).fill(false);
    let phase = 'wait'; // wait | decoy | go | done
    let t = 0, fireAt = rand(1.5, 4.5);
    let decoyAt = Math.random() < 0.45 ? rand(0.8, fireAt - 0.4) : Infinity, decoyEnd = 0;
    const cpuDelay = api.players.map((p) => (p.cpu ? rand(0.28, 0.55) : Infinity));
    const cpuFalseStart = api.players.map((p) => p.cpu && Math.random() < 0.08);
    let flash = new Array(n).fill(0);
    let winner = -1, goT = 0;

    function tap(i) {
      if (out[i] || phase === 'done') return;
      if (phase === 'go') {
        winner = i; phase = 'done'; flash[i] = 1; sfx.press(); buzz(30);
        api.endRound(i);
      } else {
        out[i] = true; sfx.bad(); buzz(80);
        const alive = out.map((o, k) => (!o ? k : -1)).filter((k) => k >= 0);
        if (alive.length === 1 && n > 1) { phase = 'done'; api.endRound(alive[0]); }
        else if (alive.length === 0) { phase = 'done'; api.endRound(-1); }
      }
    }

    return {
      update(dt) {
        t += dt;
        if (phase === 'wait' && t >= decoyAt) { phase = 'decoy'; decoyEnd = t + 0.7; sfx.hit(); }
        if (phase === 'decoy' && t >= decoyEnd) { phase = 'wait'; decoyAt = Infinity; }
        if (phase === 'wait' && t >= fireAt) { phase = 'go'; goT = 0; sfx.go(); }
        if (phase === 'go') goT += dt;
        api.players.forEach((p, i) => {
          if (!p.cpu || out[i]) return;
          if (cpuFalseStart[i] && t > fireAt * 0.6 && phase === 'wait') { cpuFalseStart[i] = false; tap(i); }
          if (phase === 'go' && goT >= cpuDelay[i]) tap(i);
        });
        flash = flash.map((f) => Math.max(0, f - dt * 2));
      },
      down(seat) { tap(seat.index); },
      render(g) {
        api.seats.forEach((s, i) => inSeat(g, s, (g, w, h) => {
          const p = api.players[i];
          const pad = 8, lit = (phase === 'go' || phase === 'done') && winner === i;
          chunk(g, pad, pad, w - pad * 2, h - pad * 2, 24, out[i] ? '#c9cfdb' : lit ? p.color.main : p.color.light, { depth: 7 });
          const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.22;
          if (out[i]) { text(g, 'Too early!', cx, cy, Math.min(30, w * 0.09), '#fff', 'center', 800, 5); return; }
          if (phase === 'go' || (phase === 'done' && winner >= 0)) star(g, cx, cy, r, '#38e07b');
          else if (phase === 'decoy') { g.fillStyle = '#ff4f5e'; g.beginPath(); g.arc(cx, cy, r * 0.9, 0, Math.PI * 2); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
          else {
            text(g, 'Wait for', cx, cy - 18, Math.min(26, w * 0.08), INK, 'center', 700);
            star(g, cx, cy + 26, r * 0.35, '#38e07b');
          }
          text(g, p.label + (p.keys ? '  ' + p.keys : ''), cx, h - 36, Math.min(20, w * 0.07), p.color.main, 'center', 800, 4);
        }));
      },
    };
  },
};

function star(g, cx, cy, r, color) {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath(); g.fillStyle = color; g.fill(); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
}
