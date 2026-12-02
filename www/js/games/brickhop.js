// Brick Hop: bricks slide in from the sides. Jump so each one slides under you, land on it, and build the tower.
import { sfx, buzz, rand, INK, text, chunk, COLORS, disc } from '../engine.js';
import { drawImg } from '../assets.js';

export default {
  id: 'brickhop',
  title: 'Brick Hop',
  tagline: 'Jump, land, stack higher',
  howTo: 'Bricks slide in from the left and right. Tap (or press Space) to jump so the brick slides under you, then land on top of it. Get hit and it\'s over. Land in the middle for a Perfect bonus.',
  icon: '🧱',
  minPlayers: 1, maxPlayers: 1,
  barFrac: 0.12,
  tapAnywhere: true,
  bg: '#bfe8ff',
  create(api) {
    let W, H, bh, bw, cs, cx, G, jumpV;
    function layout(a) {
      W = a.W; H = a.H; bh = Math.round(W * 0.085); bw = W * 0.34; cs = bh * 1.05; cx = W / 2;
      G = H * 3.2; jumpV = Math.sqrt(2 * G * bh * 1.7);
    }
    layout(api);
    const PALETTE = [COLORS[0], COLORS[1], COLORS[2], COLORS[3]];
    const stack = [{ x: cx - bw / 2, level: 0, c: { main: '#a7b2c6', dark: '#7d879b' } }]; // base
    let level = 0;           // number of bricks on top of base
    let hero = { y: 0, vy: 0, air: false, squash: 0 }; // y = feet height above base top, in px
    let brick = null, score = 0, perfectT = 0, ended = false, t = 0, cam = 0, side = 1, deadT = 0;
    let clouds = Array.from({ length: 6 }, () => ({ x: rand(0, 1), y: rand(0, 1), s: rand(0.6, 1.3) }));

    function spawn() {
      side = -side;
      const speed = W * Math.min(1.25, 0.45 + level * 0.03) * rand(0.9, 1.1);
      brick = { x: side < 0 ? -bw - rand(0, W * 0.3) : W + rand(0, W * 0.3), dir: side < 0 ? 1 : -1, v: speed, c: PALETTE[level % 4] };
    }
    spawn();
    const topY = () => level * bh; // feet height when standing on the stack

    function jump() {
      if (hero.air || ended) return;
      hero.air = true; hero.vy = jumpV; sfx.whoosh(); buzz(8);
    }

    return {
      resize: layout,
      update(dt) {
        t += dt;
        perfectT = Math.max(0, perfectT - dt);
        hero.squash = Math.max(0, hero.squash - dt * 4);
        if (ended) { deadT += dt; hero.vy -= G * dt; hero.y += hero.vy * dt; return; }
        // hero physics
        if (hero.air) {
          hero.vy -= G * dt; hero.y += hero.vy * dt;
        }
        // brick motion
        if (brick) {
          brick.x += brick.dir * brick.v * dt;
          const bTop = topY() + bh;               // brick's top surface height
          const overlap = brick.x < cx + cs * 0.4 && brick.x + bw > cx - cs * 0.4;
          if (overlap) {
            if (hero.y < bTop - 2) {
              // feet below the brick top while it's under/next to us: hit
              if (!hero.air || hero.vy > 0 && hero.y < bTop - bh * 0.6 || hero.vy <= 0 && hero.y < bTop - bh * 0.5) {
                ended = true; hero.vy = jumpV * 0.6; sfx.bad(); buzz(120);
                setTimeout(() => api.finish(score), 900);
                return;
              }
            }
            if (hero.air && hero.vy <= 0 && hero.y <= bTop && hero.y >= bTop - bh * 0.5) {
              // land on the moving brick: it locks into the tower
              hero.y = bTop; hero.vy = 0; hero.air = false; hero.squash = 1;
              const off = Math.abs(brick.x + bw / 2 - cx);
              level++; score++;
              if (off < W * 0.04) { score++; perfectT = 0.9; sfx.point(); } else sfx.thunk();
              buzz(15);
              stack.push({ x: brick.x, level, c: brick.c });
              brick = null;
              setTimeout(() => { if (!ended) spawn(); }, 250);
              return;
            }
          }
          if (brick && (brick.dir > 0 ? brick.x > W + 10 : brick.x + bw < -10)) spawn();
        }
        // land back on the stack
        if (hero.air && hero.y <= topY()) { hero.y = topY(); hero.vy = 0; hero.air = false; hero.squash = 0.6; }
        // camera follows the tower
        const want = Math.max(0, topY() - H * 0.35);
        cam += (want - cam) * Math.min(1, dt * 4);
      },
      down() { jump(); },
      render(g) {
        const groundY = H - api.seats[0].h - bh * 1.5 + cam; // screen y of base top
        const sy = (h) => groundY - h;                         // height -> screen y
        // sky gets darker as you climb
        const k = Math.min(1, cam / (H * 6));
        g.fillStyle = `rgb(${191 - k * 120},${232 - k * 150},${255 - k * 90})`; g.fillRect(0, 0, W, H);
        clouds.forEach((c) => {
          const y = ((c.y * H + cam * 0.3) % (H + 80)) - 40;
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.beginPath(); g.ellipse(c.x * W, y, 50 * c.s, 18 * c.s, 0, 0, 7); g.ellipse(c.x * W + 30 * c.s, y - 10 * c.s, 30 * c.s, 16 * c.s, 0, 0, 7); g.fill();
        });
        // ground
        if (sy(0) < H) { g.fillStyle = '#3fcf5e'; g.fillRect(0, sy(0) + bh, W, H); g.fillStyle = INK; g.fillRect(0, sy(0) + bh, W, 3); }
        // tower
        stack.forEach((b, i) => {
          const y = sy(b.level * bh);
          if (y > H + bh || y < -bh * 2) return;
          drawBrick(g, b.x, y, bw, bh, b.c, i === 0 ? 'brick_base' : `brick_${(b.level - 1) % 4 + 1}`);
        });
        if (brick) drawBrick(g, brick.x, sy(topY() + bh), bw, bh, brick.c, `brick_${level % 4 + 1}`);
        // hero
        const hy = sy(hero.y);
        g.save(); g.translate(cx, hy);
        if (ended) g.rotate(deadT * 6);
        const sq = hero.squash * 0.25;
        g.scale(1 + sq, 1 - sq);
        if (!drawImg(g, 'hopper', 0, -cs / 2, cs * 1.2, cs * 1.2)) {
          chunk(g, -cs / 2, -cs, cs, cs, cs * 0.3, COLORS[3].main, { depth: 4, lw: 3 });
          disc(g, -cs * 0.15, -cs * 0.62, cs * 0.13, '#fff', 2); disc(g, cs * 0.17, -cs * 0.62, cs * 0.13, '#fff', 2);
          disc(g, -cs * 0.12, -cs * 0.6, cs * 0.055, INK, 0); disc(g, cs * 0.2, -cs * 0.6, cs * 0.055, INK, 0);
        }
        g.restore();
        text(g, String(score), W / 2, 56, 48, '#fff', 'center', 800, 8);
        if (perfectT > 0) text(g, 'Perfect! +1', W / 2, 108, 24, COLORS[3].main, 'center', 800, 5);
        const s = api.seats[0];
        chunk(g, s.x + 8, s.y + 8, s.w - 16, s.h - 16, 18, COLORS[2].main, { pressed: hero.air });
        text(g, api.upright ? 'SPACE to jump' : 'TAP to jump', W / 2, s.y + s.h / 2 - 2, 22, '#fff', 'center', 800, 5);
      },
    };
  },
};

function drawBrick(g, x, y, w, h, c, key) {
  if (drawImg(g, key, x + w / 2, y + h / 2, w, h)) return;
  chunk(g, x, y, w, h, 8, c.main, { depth: 5, lw: 3 });
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 8, y + 5, w - 16, 4);
  g.strokeStyle = 'rgba(38,48,66,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x + w / 3, y + 3); g.lineTo(x + w / 3, y + h - 7); g.moveTo(x + 2 * w / 3, y + 3); g.lineTo(x + 2 * w / 3, y + h - 7); g.stroke();
}
