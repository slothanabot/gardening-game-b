// Herb & Harvest — boot, game loop and input. The whole game state lives in
// one object; garden.js grows it, market.js prices it, render.js draws it.
import { HERBS, herbById } from './herbs.js';
import { weatherForDay, SEASONS, seasonOfDay } from './weather.js';
import { makeOrder } from './market.js';
import { newGarden, plant, water, harvest, unlockPlot, sell, sellAll, endDay, deliverOrder } from './garden.js';
import { drawGame, layout, rightPanelLayout, W, H } from './render.js';
import { applyShot } from './shots.js';
import * as sfx from './audio.js';

const DAY_LENGTH = 75; // seconds of real time per garden day

function newState(seed) {
  const state = {
    seed,
    day: 1,
    dayLength: DAY_LENGTH,
    dayTimer: DAY_LENGTH,
    weather: weatherForDay(seed, 1),
    coins: 60,
    rep: 0,
    plots: newGarden(),
    seeds: { basil: 5, mint: 3, thyme: 0, rosemary: 0, sage: 0, lavender: 0, chamomile: 0 },
    basket: { basil: 0, mint: 0, thyme: 0, rosemary: 0, sage: 0, lavender: 0, chamomile: 0 },
    orders: [makeOrder(seed, 1, 0), makeOrder(seed, 1, 1)],
    tool: 'seed',
    selectedSeed: 'basil',
    message: 'Welcome to your herb garden! Plant basil, water it, harvest it, sell it.',
    hint: 'Click a seed, then a bed. Press 2 for the watering can, Space to end the day.',
    stats: { planted: 0, harvested: 0, orders: 0, earned: 0, streak: 0, streakDay: 1, bestStreak: 0 },
  };
  return state;
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261202) >>> 0;
const state = newState(seed);
applyShot(state, params.get('shot'));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const ui = { mouse: null, hoverPlot: -1 };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function say(msg) {
  state.message = msg;
  statusEl.textContent = msg;
}

function toGameCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

function buySeed(herbId) {
  const herb = herbById(herbId);
  if (!herb) return;
  if (state.rep < herb.rep) {
    say(`Need ${herb.rep}★ reputation to buy ${herb.name} seeds.`);
    sfx.playError();
    return;
  }
  if (state.coins < herb.seedCost) {
    say(`Not enough coins for ${herb.name} seeds (${herb.seedCost}c).`);
    sfx.playError();
    return;
  }
  state.coins -= herb.seedCost;
  state.seeds[herbId] = (state.seeds[herbId] || 0) + 1;
  state.selectedSeed = herbId;
  state.tool = 'seed';
  say(`Bought 1 ${herb.name} seed for ${herb.seedCost} coins.`);
  sfx.playCoin();
}

function doEndDay() {
  const weather = endDay(state);
  say(`Day ${state.day - 1} ends — ${SEASONS[seasonOfDay(state.day)].name}, ${weather} today. The garden grows...`);
  sfx.playDay();
  // A fresh order may arrive at dawn.
  if (state.orders.length < 3 && (state.day % 2 === 1)) {
    state.orders.push(makeOrder(state.seed, state.day, state.orders.length));
  }
}

function clickAt(x, y) {
  const L = layout();
  // Plots.
  for (let i = 0; i < L.plots.length; i++) {
    const r = L.plots[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      const plot = state.plots[i];
      if (!plot.unlocked) {
        say(unlockPlot(state, i));
        sfx.playCoin();
        return;
      }
      if (state.tool === 'seed') {
        const msg = plant(state, i, state.selectedSeed);
        say(msg);
        if (msg.startsWith('Planted')) sfx.playPlant(); else sfx.playError();
      } else if (state.tool === 'water') {
        say(water(state, i));
        sfx.playWater();
      } else {
        const msg = harvest(state, i);
        say(msg);
        if (msg.startsWith('Harvested')) sfx.playHarvest(); else sfx.playError();
      }
      return;
    }
  }
  // Seed pouch rows: click name to select, click BUY to buy.
  const sp = L.seedPanel;
  if (x >= sp.x && x <= sp.x + sp.w && y >= sp.y && y <= sp.y + sp.h) {
    const row = Math.floor((y - (sp.y + 44)) / 62);
    if (row >= 0 && row < HERBS.length) {
      const herb = HERBS[row];
      if (x > sp.x + sp.w - 60) buySeed(herb.id);
      else {
        state.selectedSeed = herb.id;
        state.tool = 'seed';
        say(`${herb.name}: ${herb.blurb}`);
        sfx.playClick();
      }
    }
    return;
  }
  // Tool buttons.
  const tb = L.tools;
  if (y >= tb.y && y <= tb.y + 60 && x >= tb.x && x <= tb.x + tb.w) {
    const idx = Math.floor((x - tb.x) / 69);
    const tools = ['seed', 'water', 'harvest'];
    if (tools[idx]) {
      state.tool = tools[idx];
      say(tools[idx] === 'water' ? 'Watering can in hand — click a bed to water it.' : tools[idx] === 'harvest' ? 'Harvest tool in hand — click a ripe bed.' : 'Seed pouch open — pick a seed, then a bed.');
      sfx.playClick();
    }
    return;
  }
  // Right panel: sell-all button, per-herb sell, and order deliver buttons.
  // Coordinates come from render.js's rightPanelLayout, the same source the
  // drawing uses, so clicks always land where the button is drawn.
  const rp = L.rightPanel;
  if (x >= rp.x && x <= rp.x + rp.w && y >= rp.y && y <= rp.y + rp.h) {
    const RPL = rightPanelLayout(state);
    const sa = RPL.sellAll;
    if (y >= sa.y && y <= sa.y + sa.h) {
      say(sellAll(state));
      sfx.playCoin();
      return;
    }
    // Basket rows: click a herb's "sell" to sell one of it.
    for (const row of RPL.basketRows) {
      if (y >= row.y - 8 && y <= row.y + 8 && x > rp.x + rp.w - 90) {
        say(sell(state, row.herb.id, 1));
        sfx.playCoin();
        return;
      }
    }
    // Order rows.
    for (const row of RPL.orderRows) {
      if (y >= row.y - 10 && y <= row.y + 24 && x > rp.x + rp.w - 90) {
        say(deliverOrder(state, row.order.id));
        sfx.playCoin();
        return;
      }
    }
    return;
  }
  // End Day button.
  const eb = L.endDay;
  if (x >= eb.x && x <= eb.x + eb.w && y >= eb.y && y <= eb.y + eb.h) {
    doEndDay();
  }
}

canvas.addEventListener('click', (e) => {
  const p = toGameCoords(e);
  clickAt(p.x, p.y);
});
canvas.addEventListener('mousemove', (e) => {
  const p = toGameCoords(e);
  ui.mouse = p;
  const L = layout();
  ui.hoverPlot = L.plots.findIndex((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
});
canvas.addEventListener('mouseleave', () => {
  ui.mouse = null;
  ui.hoverPlot = -1;
});

window.addEventListener('keydown', (e) => {
  if (e.key === '1') { state.tool = 'seed'; say('Seed pouch open — pick a seed, then a bed.'); }
  else if (e.key === '2') { state.tool = 'water'; say('Watering can in hand — click a bed to water it.'); }
  else if (e.key === '3') { state.tool = 'harvest'; say('Harvest tool in hand — click a ripe bed.'); }
  else if (e.key === ' ') { e.preventDefault(); doEndDay(); }
  else if (e.key === 'm' || e.key === 'M') { say(sfx.toggleMute() ? 'Sound off.' : 'Sound on.'); }
  else if (e.key >= '4' && e.key <= '9') {
    const herb = HERBS[Number(e.key) - 4];
    if (herb) { state.selectedSeed = herb.id; state.tool = 'seed'; }
  }
});

// Test hook for the maker's own play-tests: drives the real game state.
window.__herb = {
  state,
  clickAt,
  endDay: doEndDay,
  buySeed,
  layout,
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!params.get('shot')) {
    state.dayTimer -= dt;
    if (state.dayTimer <= 0) doEndDay();
  }
  drawGame(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
