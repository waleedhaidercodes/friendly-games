import { COLORS, KEYS, Match, settings, audio, isTouch } from './engine.js';
import { loadAssets, img } from './assets.js';
import fliprunner from './games/fliprunner.js';
import stickit from './games/stickit.js';
import brickhop from './games/brickhop.js';
import quickdraw from './games/quickdraw.js';
import ringout from './games/ringout.js';
import trails from './games/trails.js';

const GAMES = [fliprunner, stickit, brickhop, quickdraw, ringout, trails];

const $ = (s) => document.querySelector(s);
const state = load();
function load() {
  const d = { humans: 1, cpus: 0 };
  try { return { ...d, ...JSON.parse(localStorage.getItem('fg-state') || '{}') }; } catch { return d; }
}
function save() { try { localStorage.setItem('fg-state', JSON.stringify(state)); } catch {} }
Object.assign(settings, { sound: state.sound !== false, haptics: state.haptics !== false });

const total = () => state.humans + state.cpus;
function fixCounts() { if (total() > 4) state.cpus = 4 - state.humans; }
function fits(g) { return total() >= (g.minPlayers || 2) && total() <= (g.maxPlayers || 4); }

function card(g) {
  const ok = fits(g);
  const icon = img(`icon_${g.id}`);
  const range = (g.maxPlayers || 4) === 1 ? '1 player' : `${g.minPlayers || 2}–${g.maxPlayers || 4} players`;
  return `<button class="card ${ok ? '' : 'off'}" data-g="${g.id}" style="--c:${g.bg || '#fff'}">
    <span class="art">${icon ? `<img src="${icon.src}" alt="">` : `<span class="emoji">${g.icon}</span>`}</span>
    <span class="t">${g.title}</span>
    <span class="s">${g.tagline}</span>
    <span class="n">${range}</span>
  </button>`;
}

function renderMenu() {
  fixCounts();
  $('#humans').innerHTML = [1, 2, 3, 4].map((k) =>
    `<button class="seg ${state.humans === k ? 'on' : ''}" data-h="${k}">${k}</button>`).join('');
  $('#cpus').innerHTML = [0, 1, 2, 3].map((k) =>
    `<button class="seg ${state.cpus === k ? 'on' : ''}" data-c="${k}" ${state.humans + k <= 4 ? '' : 'disabled'}>${k}</button>`).join('');
  const kb = !isTouch();
  $('#lineup').innerHTML = players().map((p, i) =>
    `<span class="chip" style="background:${p.color.main}">${p.label}${p.cpu ? ' · CPU' : kb ? ` · ${KEYS[i].hint}` : ''}</span>`).join('');
  const solo = GAMES.filter((g) => (g.minPlayers || 2) === 1);
  const party = GAMES.filter((g) => (g.minPlayers || 2) > 1);
  $('#solo').innerHTML = solo.map(card).join('');
  $('#party').innerHTML = party.map(card).join('');
  $('#sound').textContent = settings.sound ? '🔊' : '🔇';
  const logo = img('logo'); if (logo) $('h1').innerHTML = `<img src="${logo.src}" alt="Friendly Games" style="height:56px">`;
}

function players() {
  const list = [];
  for (let i = 0; i < total(); i++) {
    const cpu = i >= state.humans;
    list.push({ color: COLORS[i], cpu, label: cpu ? `CPU ${i + 1 - state.humans}` : `P${i + 1}` });
  }
  return list;
}

let pendingGame = null;
function showHowTo(game) {
  pendingGame = game;
  const ok = fits(game);
  $('#howto-title').textContent = `${game.icon} ${game.title}`;
  $('#howto-text').textContent = game.howTo;
  $('#howto-target').textContent = ok
    ? (total() === 1 ? 'Beat your best score.' : `First to ${game.targetScore || 3} round wins takes the match.`)
    : `${game.title} needs ${game.minPlayers || 2}–${game.maxPlayers || 4} players. Change players or CPUs above.`;
  $('#howto-keys').textContent = !isTouch() && ok
    ? players().filter((p) => !p.cpu).map((p, i) => `${p.label}: ${KEYS[i].hint}`).join('   ') + '   ·   Esc: menu'
    : '';
  $('#play').disabled = !ok;
  $('#howto').hidden = false;
}

function start(game) {
  $('#menu').hidden = true; $('#howto').hidden = true;
  const cv = $('#stage'); cv.hidden = false;
  audio();
  if (isTouch() && document.documentElement.requestFullscreen && !document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  new Match(cv, game, players(), () => { cv.hidden = true; $('#menu').hidden = false; renderMenu(); });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.h) { state.humans = +b.dataset.h; fixCounts(); save(); renderMenu(); }
  else if (b.dataset.c !== undefined) { state.cpus = +b.dataset.c; save(); renderMenu(); }
  else if (b.dataset.g) showHowTo(GAMES.find((g) => g.id === b.dataset.g));
  else if (b.id === 'play') start(pendingGame);
  else if (b.id === 'back') $('#howto').hidden = true;
  else if (b.id === 'sound') { settings.sound = !settings.sound; state.sound = settings.sound; save(); renderMenu(); }
});
document.addEventListener('keydown', (e) => {
  if ($('#howto').hidden || !$('#stage').hidden) return;
  if (e.code === 'Enter' && !$('#play').disabled) start(pendingGame);
  if (e.code === 'Escape') $('#howto').hidden = true;
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !location.hostname.endsWith('claude.ai')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
renderMenu();
loadAssets().then(renderMenu);
