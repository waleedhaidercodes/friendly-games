// Stick It: throw darts into a spinning wheel. Hit another dart and it's over. Clear the stage to get a faster wheel.
import { sfx, buzz, rand, INK, text, disc, chunk, COLORS } from '../engine.js';
import { drawImg } from '../assets.js';

const GAP = 0.2; // min angle between darts (radians)

export default {
  id: 'stickit',
  title: 'Stick It',
  tagline: 'Darts vs. a spinning wheel',
  howTo: 'Tap (or press Space) to throw a dart into the spinning wheel. Don\'t hit a dart that\'s already stuck. Use up all your darts to clear the stage.',
  icon: '🎯',
  minPlayers: 1, maxPlayers: 1,
  barFrac: 0.12,
  tapAnywhere: true,
  bg: '#9fe0c9',
  create(api) {
    let W = api.W, H = api.H, cx, cy, R, dartLen;
    function layout(a) { W = a.W; H = a.H; cx = W / 2; cy = H * 0.34; R = Math.min(W * 0.27, H * 0.17); dartLen = R * 0.75; }
    layout(api);
    let stage = 0, score = 0, rot = 0, t = 0, ended = false;
    let stuck = [], fruits = [], left = 0, flying = null, bounce = null, burst = 0, shake = 0, pattern;

    function newStage() {
      stage++; t = 0; burst = 0; stuck = []; fruits = [];
      left = 6 + Math.min(6, stage);
      const pre = Math.min(4, Math.floor(stage / 2));
      for (let k = 0; k < pre; k++) stuck.push(placeFree());
      if (Math.random() < 0.7) fruits.push({ a: placeFree(), hit: false });
      const boss = stage % 5 === 0;
      pattern = {
        base: (1.6 + stage * 0.18) * (Math.random() < 0.5 ? 1 : -1),
        wobble: stage > 2 ? rand(0.6, 1.6) : 0, freq: rand(0.6, 1.4), reverse: stage > 3 && Math.random() < 0.5, boss,
      };
    }
    function placeFree() {
      for (let tries = 0; tries < 50; tries++) {
        const a = rand(0, Math.PI * 2);
        if (stuck.every((s) => angDist(s, a) > GAP * 1.6) && fruits.every((f) => angDist(f.a, a) > GAP)) return a;
      }
      return rand(0, Math.PI * 2);
    }
    const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    newStage();

    function speedAt(tt) {
      let s = pattern.base + Math.sin(tt * pattern.freq * 2) * pattern.wobble;
      if (pattern.reverse && Math.floor(tt / 2.5) % 2) s = -s;
      return pattern.boss ? s * 1.3 : s;
    }
    const dartStartY = () => H - api.seats[0].h - dartLen * 0.9;

    function throwDart() {
      if (flying || bounce || ended || burst || left <= 0) return;
      flying = { y: dartStartY() }; left--; sfx.whoosh();
    }

    return {
      resize: layout,
      update(dt) {
        t += dt; rot += speedAt(t) * dt;
        shake = Math.max(0, shake - dt * 40);
        if (burst) {
          burst += dt;
          if (burst > 0.9) newStage();
          return;
        }
        if (flying) {
          flying.y -= H * 3.2 * dt;
          if (flying.y - dartLen / 2 <= cy + R) {
            const local = Math.PI / 2 - rot; // wheel-frame angle of the bottom point
            const clash = stuck.some((s) => angDist(s, local) < GAP);
            if (clash) {
              bounce = { y: cy + R + dartLen / 2, vy: H * 0.8, vx: rand(-200, 200), a: 0 };
              flying = null; ended = true; sfx.bad(); buzz(120); shake = 10;
              setTimeout(() => api.finish(score), 700);
            } else {
              stuck.push(local); score++; flying = null; sfx.thunk(); buzz(15); shake = 3;
              const f = fruits.find((f) => !f.hit && angDist(f.a, local) < GAP); if (f) { f.hit = true; score += 3; sfx.point(); }
              if (left === 0) { burst = 0.001; sfx.win(); buzz(50); score += 2; }
            }
          }
        }
        if (bounce) { bounce.y += bounce.vy * dt; bounce.vy += 1800 * dt; bounce.a += 9 * dt; }
      },
      down() { throwDart(); },
      render(g) {
        // backdrop stripes
        g.fillStyle = 'rgba(255,255,255,0.18)';
        for (let k = -2; k < 12; k++) { g.save(); g.translate(W / 2, H * 0.34); g.rotate(k * Math.PI / 6 + t * 0.05); g.fillRect(0, -18, H, 36); g.restore(); }
        g.save(); if (shake) g.translate(rand(-shake, shake), rand(-shake, shake));
        // wheel
        const sc = burst ? 1 + burst * 0.6 : 1;
        g.save(); g.translate(cx, cy); g.scale(sc, sc); g.globalAlpha = burst ? Math.max(0, 1 - burst * 1.2) : 1;
        g.rotate(rot);
        // stuck darts (behind the wheel face)
        stuck.forEach((a) => drawDart(g, Math.cos(a) * (R + dartLen * 0.45), Math.sin(a) * (R + dartLen * 0.45), a - Math.PI / 2, dartLen));
        if (!drawImg(g, pattern.boss ? 'stick_wheel_boss' : 'stick_wheel', 0, 0, R * 2.1, R * 2.1)) {
          disc(g, 0, 6, R, INK, 0);
          disc(g, 0, 0, R, pattern.boss ? '#ff8a3d' : '#f3b26b', 4);
          for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.92, k * Math.PI / 4, k * Math.PI / 4 + Math.PI / 8); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(); }
          disc(g, 0, 0, R * 0.62, pattern.boss ? '#ffb27a' : '#ffd49a', 3);
          disc(g, 0, 0, R * 0.26, COLORS[0].main, 3);
        }
        fruits.forEach((f) => {
          if (f.hit) return;
          const fx = Math.cos(f.a) * (R + 14), fy = Math.sin(f.a) * (R + 14);
          if (!drawImg(g, 'stick_bonus', fx, fy, 30, 30)) { disc(g, fx, fy, 13, '#ff4f5e', 3); disc(g, fx - 4, fy - 4, 4, 'rgba(255,255,255,0.7)', 0); }
        });
        g.restore();
        if (flying) drawDart(g, cx, flying.y, 0, dartLen);
        if (bounce) drawDart(g, cx + bounce.vx * 0.3, bounce.y, bounce.a, dartLen);
        g.restore();
        // ready dart and remaining count
        if (!flying && !bounce && !burst && left > 0) drawDart(g, cx, dartStartY(), 0, dartLen);
        for (let k = 0; k < left + (flying ? 0 : 0); k++) {
          const y = H - api.seats[0].h - 30 - k * 22;
          g.globalAlpha = 0.9; chunk(g, 18, y - 8, 12, 18, 4, '#fff', { depth: 3, lw: 2 }); g.globalAlpha = 1;
        }
        text(g, String(score), W / 2, 50, 44, '#fff', 'center', 800, 7);
        text(g, pattern.boss ? `Boss stage ${stage}` : `Stage ${stage}`, W / 2, 92, 18, INK, 'center', 700);
        const s = api.seats[0];
        chunk(g, s.x + 8, s.y + 8, s.w - 16, s.h - 16, 18, COLORS[1].main, { pressed: !!flying });
        text(g, api.upright ? 'SPACE to throw' : 'TAP to throw', W / 2, s.y + s.h / 2 - 2, 22, '#fff', 'center', 800, 5);
      },
    };
  },
};

function drawDart(g, x, y, angle, len) {
  if (drawImg(g, 'stick_dart', x, y, len * 0.28, len, angle)) return;
  g.save(); g.translate(x, y); g.rotate(angle);
  const w = len * 0.12;
  g.lineJoin = 'round'; g.lineWidth = 2.5; g.strokeStyle = INK;
  // tip
  g.beginPath(); g.moveTo(0, -len / 2); g.lineTo(w * 0.35, -len * 0.25); g.lineTo(-w * 0.35, -len * 0.25); g.closePath(); g.fillStyle = '#e8ecf3'; g.fill(); g.stroke();
  // barrel
  g.beginPath(); g.roundRect ? g.roundRect(-w / 2, -len * 0.25, w, len * 0.45, w / 2) : g.rect(-w / 2, -len * 0.25, w, len * 0.45);
  g.fillStyle = '#2f9bff'; g.fill(); g.stroke();
  // flights
  g.beginPath(); g.moveTo(0, len * 0.18); g.lineTo(w * 1.3, len * 0.5); g.lineTo(-w * 1.3, len * 0.5); g.closePath(); g.fillStyle = '#ffc21a'; g.fill(); g.stroke();
  g.restore();
}
