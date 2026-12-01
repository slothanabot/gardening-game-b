// All canvas drawing for Herb & Harvest: the garden beds, the plants at every
// growth stage, the watering can in hand, the seed and harvest inventories,
// the market stall, the orders and the season calendar.
import { HERBS, herbById, growthStage, STAGE_NAMES } from './herbs.js';
import { SEASONS, DAYS_PER_SEASON, seasonOfDay, dayInSeason, WEATHER } from './weather.js';
import { priceFor, starsFor } from './market.js';
import { PLOT_UNLOCK_COST } from './garden.js';

export const W = 1280;
export const H = 720;

// Layout: left seed pouch, centre beds, right market + calendar.
export function layout() {
  const plots = [];
  const x0 = 232;
  const y0 = 92;
  const pw = 168;
  const ph = 128;
  const gx = 22;
  const gy = 18;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      plots.push({ x: x0 + c * (pw + gx), y: y0 + r * (ph + gy), w: pw, h: ph });
    }
  }
  return {
    plots,
    seedPanel: { x: 12, y: 80, w: 204, h: 560 },
    tools: { x: 12, y: 648, w: 204, h: 60 },
    rightPanel: { x: 1012, y: 80, w: 256, h: 560 },
    endDay: { x: 1012, y: 648, w: 256, h: 60 },
    gardenLabel: { x: 232, y: 66 },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One herb plant, drawn for its growth stage. Same shape language for every
// herb, coloured and flowered per herb so each is recognisable at a glance.
export function drawPlant(ctx, herb, stage, cx, baseY, scale, wilted) {
  const s = scale;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    ctx.fillStyle = '#e8d8a8';
    for (const [dx, dy] of [[-8, -3], [6, -6], [0, -2]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const col = wilted ? '#9a8a5a' : herb.leaf;
  const dark = wilted ? '#7a6a42' : herb.dark;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  if (stage === 1) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2 * s, -10 * s, 0, -16 * s); ctx.stroke();
    leaf(ctx, 0, -14 * s, 14 * s, -0.7, col);
    leaf(ctx, 0, -14 * s, 14 * s, 0.7, col);
  } else if (stage === 2) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3 * s, -18 * s, 0, -30 * s); ctx.stroke();
    leaf(ctx, 0, -16 * s, 18 * s, -0.8, col);
    leaf(ctx, 0, -20 * s, 18 * s, 0.8, col);
    leaf(ctx, 0, -28 * s, 14 * s, -0.4, col);
    leaf(ctx, 0, -28 * s, 14 * s, 0.5, col);
  } else {
    const stems = stage === 3 ? [-14, 0, 14] : [-18, -6, 6, 18];
    for (const dx of stems) {
      ctx.beginPath();
      ctx.moveTo(dx * 0.4 * s, 0);
      ctx.quadraticCurveTo(dx * s, -22 * s, dx * s, -38 * s);
      ctx.stroke();
      leaf(ctx, dx * s, -22 * s, 16 * s, -0.9, col);
      leaf(ctx, dx * s, -30 * s, 16 * s, 0.9, col);
    }
    if (stage === 4) {
      for (const dx of stems) {
        ctx.fillStyle = herb.flower;
        ctx.beginPath();
        ctx.arc(dx * s, -42 * s, 5.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2b134';
        ctx.beginPath();
        ctx.arc(dx * s, -42 * s, 2.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// The watering can, drawn at the cursor while the water tool is in hand.
export function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f7fbf';
  ctx.strokeStyle = '#2a5a8a';
  ctx.lineWidth = 2;
  roundRect(ctx, -14, -10, 30, 22, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath(); // spout
  ctx.moveTo(14, -4);
  ctx.lineTo(30, -14);
  ctx.lineTo(34, -10);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7ec8f0'; // rose head
  ctx.beginPath();
  ctx.arc(33, -13, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath(); // handle
  ctx.arc(-14, 1, 9, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f0'; // falling drops
  for (const [dx, dy] of [[36, -2], [42, 4], [38, 12]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSeasonIcon(ctx, kind, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (kind === 'sun') {
    ctx.beginPath(); ctx.arc(0, 0, 6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2 * s;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8 * s, Math.sin(a) * 8 * s);
      ctx.lineTo(Math.cos(a) * 12 * s, Math.sin(a) * 12 * s);
      ctx.stroke();
    }
  } else if (kind === 'bloom') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 6 * s, Math.sin(a) * 6 * s, 5 * s, 3 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2b134';
    ctx.beginPath(); ctx.arc(0, 0, 3.5 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'leaf') {
    ctx.beginPath();
    ctx.ellipse(0, 0, 5 * s, 10 * s, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * 9 * s, -Math.sin(a) * 9 * s);
      ctx.lineTo(Math.cos(a) * 9 * s, Math.sin(a) * 9 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawStars(ctx, rep, x, y) {
  const stars = starsFor(rep);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < stars ? '#f2b134' : '#5a6b52';
    ctx.font = '18px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(i < stars ? '★' : '☆', x + i * 20, y);
  }
  text(ctx, `${rep.toFixed(2)} rep`, x + 106, y, 12, '#dfe8d8');
}

// One source of truth for the right panel's rows: render.js draws from it and
// main.js hit-tests from it, so the two can never drift apart.
export function rightPanelLayout(state) {
  const rp = layout().rightPanel;
  let ry = rp.y + 16; // season calendar title
  ry += 20;
  ry += 4 * 22; // four season rows
  ry += 6;
  ry += 18; // market title
  ry += HERBS.length * 15; // one price row per herb
  ry += 4;
  ry += 18; // basket title
  const basketIds = HERBS.filter((h) => (state.basket[h.id] || 0) > 0);
  const basketRows = basketIds.map((herb, i) => ({ herb, y: ry + i * 15 }));
  ry += basketIds.length ? basketIds.length * 15 : 16;
  const sellAll = { x: rp.x + 12, y: ry + 2, w: rp.w - 24, h: 26 };
  ry += 46;
  ry += 18; // orders title
  const orderRows = state.orders.map((order, i) => ({ order, y: ry + i * 34 }));
  return { rp, basketIds, basketRows, sellAll, orderRows };
}

export function drawGame(ctx, state, ui) {
  const L = layout();
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, state.weather === 'rain' ? '#8fa8b8' : '#bfe3f0');
  sky.addColorStop(0.55, '#cfe8c8');
  sky.addColorStop(1, '#8fbf6f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,220,240,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97) % W;
      const y = (i * 53 + Math.floor(performance.now() / 40) * 7) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke();
    }
  }
  // Fence along the garden (below the label, so the label stays readable).
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(224, 84, 768, 6);
  ctx.fillRect(224, 500, 768, 6);
  for (let x = 224; x < 1000; x += 48) {
    ctx.fillRect(x, 78, 6, 14);
    ctx.fillRect(x, 494, 6, 14);
  }

  // Top bar.
  ctx.fillStyle = 'rgba(30,48,28,0.92)';
  ctx.fillRect(0, 0, W, 60);
  text(ctx, '🌿 Herb & Harvest', 16, 22, 22, '#f5e9c8', 'left', true);
  text(ctx, 'Grow herbs · mind the weather · sell at the stall', 16, 46, 12, '#b8c8a8');
  text(ctx, `🪙 ${state.coins} coins`, 470, 30, 18, '#ffd94d', 'left', true);
  const season = SEASONS[seasonOfDay(state.day)];
  drawSeasonIcon(ctx, season.icon, 640, 30, 1.1, season.color);
  text(ctx, `${season.name} · Day ${state.day} (day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON})`, 660, 30, 15, '#ffffff', 'left', true);
  text(ctx, `${WEATHER[state.weather].label} ${state.weather === 'rain' ? '🌧' : state.weather === 'sunny' ? '☀' : '☁'}`, 930, 22, 13, '#dfe8d8', 'left', true);
  drawStars(ctx, state.rep, 930, 44);
  // Day timer bar.
  const frac = Math.max(0, state.dayTimer / state.dayLength);
  ctx.fillStyle = '#22331f';
  roundRect(ctx, 1090, 16, 170, 12, 6); ctx.fill();
  ctx.fillStyle = '#f2b134';
  roundRect(ctx, 1090, 16, 170 * frac, 12, 6); ctx.fill();
  text(ctx, 'day ends soon — Space to end day', 1090, 42, 11, '#b8c8a8');

  // Garden label.
  text(ctx, 'Your garden beds — click a bed with a tool', L.gardenLabel.x, L.gardenLabel.y, 13, '#2c4423', 'left', true);

  // Plots.
  state.plots.forEach((plot, i) => {
    const r = L.plots[i];
    ctx.save();
    if (!plot.unlocked) {
      ctx.fillStyle = 'rgba(60,70,50,0.55)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      ctx.strokeStyle = '#7a8a6a';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
      text(ctx, '🔒 Locked bed', r.x + r.w / 2, r.y + 44, 14, '#e8e8d8', 'center', true);
      text(ctx, `${PLOT_UNLOCK_COST[i]} coins to clear`, r.x + r.w / 2, r.y + 68, 12, '#d8d8c8', 'center');
      text(ctx, 'Click to buy', r.x + r.w / 2, r.y + 92, 12, '#ffd94d', 'center');
      ctx.restore();
      return;
    }
    const moist = plot.moisture / 100;
    const soil = `rgb(${Math.round(96 + moist * 20)},${Math.round(64 + moist * 16)},${Math.round(38 + moist * 10)})`;
    ctx.fillStyle = soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = '#5d4023';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    // Soil rows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + (r.h / 4) * k); ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * k); ctx.stroke();
    }
    if (ui.hoverPlot === i) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14); ctx.stroke();
    }
    if (plot.herbId) {
      const herb = herbById(plot.herbId);
      const stage = growthStage(plot.progress);
      drawPlant(ctx, herb, stage, r.x + r.w / 2, r.y + r.h - 26, 1.15, plot.wilted);
      text(ctx, herb.name, r.x + 10, r.y + 16, 12, '#ffffff', 'left', true);
      text(ctx, plot.wilted ? 'WILTED — water me!' : STAGE_NAMES[stage], r.x + r.w - 10, r.y + 16, 11, plot.wilted ? '#ffb84d' : '#e8f7d8', 'right', true);
      // Growth progress bar.
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      roundRect(ctx, r.x + 10, r.y + r.h - 14, r.w - 20, 7, 3); ctx.fill();
      ctx.fillStyle = stage === 4 ? '#ffd94d' : '#7ec850';
      roundRect(ctx, r.x + 10, r.y + r.h - 14, (r.w - 20) * plot.progress, 7, 3); ctx.fill();
      if (stage === 4) {
        // Ripe beds glow gold so they read as ready at a glance.
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 4;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
        ctx.stroke();
      }
    } else {
      text(ctx, 'Empty bed', r.x + r.w / 2, r.y + r.h / 2 - 8, 13, '#e8dcc0', 'center');
      text(ctx, 'plant a seed here', r.x + r.w / 2, r.y + r.h / 2 + 12, 11, '#cbbd9a', 'center');
    }
    // Moisture drops.
    const drops = Math.round(plot.moisture / 25);
    for (let d = 0; d < 4; d++) {
      ctx.fillStyle = d < drops ? '#6fc4f0' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(r.x + 16 + d * 13, r.y + r.h - 26, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Left panel: seed pouch.
  const sp = L.seedPanel;
  ctx.fillStyle = 'rgba(30,48,28,0.92)';
  roundRect(ctx, sp.x, sp.y, sp.w, sp.h, 12); ctx.fill();
  text(ctx, '🌱 Seed Pouch', sp.x + 12, sp.y + 20, 15, '#f5e9c8', 'left', true);
  text(ctx, 'Click a seed, then a bed', sp.x + 12, sp.y + 40, 11, '#b8c8a8');
  let sy = sp.y + 62;
  for (const herb of HERBS) {
    const have = state.seeds[herb.id] || 0;
    const locked = state.rep < herb.rep;
    const selected = state.tool === 'seed' && state.selectedSeed === herb.id;
    const rowH = 62;
    if (selected) {
      ctx.fillStyle = 'rgba(255,217,77,0.25)';
      roundRect(ctx, sp.x + 6, sy - 18, sp.w - 12, rowH - 6, 8); ctx.fill();
    }
    drawPlant(ctx, herb, 3, sp.x + 26, sy + 12, 0.55, false);
    text(ctx, herb.name, sp.x + 46, sy - 6, 13, locked ? '#8a9a80' : '#ffffff', 'left', true);
    text(ctx, locked ? `needs ${herb.rep}★ rep` : `${herb.seedCost}c · ${herb.days}d · ${herb.seasons.map((s) => 'SSAW'[s]).join('/')}`, sp.x + 46, sy + 12, 10, '#b8c8a8');
    text(ctx, `×${have}`, sp.x + sp.w - 14, sy - 6, 15, have ? '#ffd94d' : '#8a9a80', 'right', true);
    text(ctx, 'BUY 1', sp.x + sp.w - 14, sy + 12, 10, state.coins >= herb.seedCost && !locked ? '#7ec850' : '#8a9a80', 'right', true);
    sy += rowH;
  }
  text(ctx, 'Seeds restock at the stall each dawn.', sp.x + 12, sp.y + sp.h - 14, 11, '#b8c8a8');

  // Tools row under the seed pouch.
  const tools = [
    { id: 'seed', label: '1 · Seeds', key: '1' },
    { id: 'water', label: '2 · Watering can', key: '2' },
    { id: 'harvest', label: '3 · Harvest', key: '3' },
  ];
  const tb = L.tools;
  tools.forEach((t, i) => {
    const bx = tb.x + i * 69;
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(30,48,28,0.92)';
    roundRect(ctx, bx, tb.y, 66, 60, 10); ctx.fill();
    ctx.fillStyle = active ? '#2c4423' : '#f5e9c8';
    if (t.id === 'water') drawWateringCan(ctx, bx + 33, tb.y + 22, 0.7);
    else if (t.id === 'seed') drawPlant(ctx, HERBS[0], 2, bx + 33, tb.y + 40, 0.7, false);
    else {
      ctx.strokeStyle = active ? '#2c4423' : '#f5e9c8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx + 33, tb.y + 20, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + 33, tb.y + 30); ctx.lineTo(bx + 33, tb.y + 44); ctx.stroke();
    }
    text(ctx, t.label, bx + 33, tb.y + 52, 9, active ? '#2c4423' : '#dfe8d8', 'center');
  });

  // Right panel: season calendar, market stall, orders, harvest basket.
  const rp = L.rightPanel;
  const RPL = rightPanelLayout(state);
  ctx.fillStyle = 'rgba(30,48,28,0.92)';
  roundRect(ctx, rp.x, rp.y, rp.w, rp.h, 12); ctx.fill();
  let ry = rp.y + 16;
  text(ctx, '🗓 Season Calendar', rp.x + 12, ry, 14, '#f5e9c8', 'left', true);
  ry += 20;
  for (let s = 0; s < 4; s++) {
    const season = SEASONS[s];
    drawSeasonIcon(ctx, season.icon, rp.x + 20, ry + 8, 0.8, season.color);
    text(ctx, season.name, rp.x + 36, ry + 8, 11, '#ffffff', 'left', true);
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const cx = rp.x + 96 + (d - 1) * 21;
      const isToday = seasonOfDay(state.day) === s && dayInSeason(state.day) === d;
      const isPast = s < seasonOfDay(state.day) || (s === seasonOfDay(state.day) && d < dayInSeason(state.day));
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#4a5a44' : '#2c4423';
      roundRect(ctx, cx, ry, 18, 16, 3); ctx.fill();
      text(ctx, String(d), cx + 9, ry + 8, 9, isToday ? '#2c4423' : '#dfe8d8', 'center');
    }
    ry += 22;
  }
  ry += 6;
  text(ctx, '🏪 Market Stall — today\'s prices', rp.x + 12, ry, 14, '#f5e9c8', 'left', true);
  ry += 18;
  for (const herb of HERBS) {
    const price = priceFor(state.seed, state.day, herb.id);
    const diff = price - herb.basePrice;
    text(ctx, herb.name, rp.x + 12, ry, 11, '#ffffff');
    text(ctx, `${price}c ${diff > 0 ? '▲' : diff < 0 ? '▼' : '—'}`, rp.x + rp.w - 12, ry, 11, diff > 0 ? '#7ec850' : diff < 0 ? '#ff9a7a' : '#b8c8a8', 'right');
    ry += 15;
  }
  ry += 4;
  text(ctx, '🧺 Harvest Basket', rp.x + 12, ry, 14, '#f5e9c8', 'left', true);
  ry += 18;
  if (!RPL.basketIds.length) {
    text(ctx, 'Empty — harvest ripe herbs!', rp.x + 12, ry, 11, '#b8c8a8');
  }
  for (const row of RPL.basketRows) {
    const herb = row.herb;
    const n = state.basket[herb.id];
    const price = priceFor(state.seed, state.day, herb.id);
    text(ctx, `${herb.name} ×${n}`, rp.x + 12, row.y, 11, '#ffffff');
    text(ctx, `sell ${n * price}c`, rp.x + rp.w - 12, row.y, 11, '#ffd94d', 'right');
  }
  // Sell-all button.
  ctx.fillStyle = RPL.basketIds.length ? '#7ec850' : '#4a5a44';
  roundRect(ctx, RPL.sellAll.x, RPL.sellAll.y, RPL.sellAll.w, RPL.sellAll.h, 8); ctx.fill();
  text(ctx, 'SELL WHOLE BASKET', rp.x + rp.w / 2, RPL.sellAll.y + 13, 12, '#1e301c', 'center', true);
  ry = RPL.sellAll.y + 46;
  text(ctx, '📋 Customer Orders', rp.x + 12, ry, 14, '#f5e9c8', 'left', true);
  ry += 18;
  if (!state.orders.length) {
    text(ctx, 'No orders today — check back tomorrow.', rp.x + 12, ry, 11, '#b8c8a8');
  }
  for (const row of RPL.orderRows) {
    const order = row.order;
    const herb = herbById(order.herbId);
    const have = state.basket[order.herbId] || 0;
    const ok = have >= order.qty;
    ctx.fillStyle = ok ? 'rgba(126,200,80,0.25)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, rp.x + 8, row.y - 10, rp.w - 16, 32, 8); ctx.fill();
    drawPlant(ctx, herb, 4, rp.x + 26, row.y + 8, 0.5, false);
    text(ctx, `${order.qty}× ${herb.name}`, rp.x + 44, row.y - 2, 11, '#ffffff', 'left', true);
    text(ctx, `+${order.reward}c · ${order.daysLeft}d left`, rp.x + 44, row.y + 12, 10, '#b8c8a8');
    text(ctx, ok ? 'DELIVER ✓' : `${have}/${order.qty}`, rp.x + rp.w - 14, row.y + 4, 11, ok ? '#ffd94d' : '#dfe8d8', 'right', true);
  }

  // End Day button.
  const eb = L.endDay;
  ctx.fillStyle = '#f2b134';
  roundRect(ctx, eb.x, eb.y, eb.w, eb.h, 12); ctx.fill();
  text(ctx, '🌙 End Day  (Space)', eb.x + eb.w / 2, eb.y + 22, 16, '#2c4423', 'center', true);
  text(ctx, 'plants grow · weather rolls · orders age', eb.x + eb.w / 2, eb.y + 44, 11, '#5d4023', 'center');

  // Message log.
  ctx.fillStyle = 'rgba(20,32,18,0.85)';
  roundRect(ctx, 232, 636, 760, 72, 10); ctx.fill();
  text(ctx, state.message, 248, 654, 13, '#f5e9c8');
  text(ctx, state.hint, 248, 674, 11, '#b8c8a8');
  text(ctx, `Planted ${state.stats.planted} · Harvested ${state.stats.harvested} · Orders done ${state.stats.orders} · Earned ${state.stats.earned}c · Best streak ${state.stats.bestStreak}`, 248, 694, 11, '#8aa078');

  // Goal banner.
  if (state.rep >= 5) {
    ctx.fillStyle = 'rgba(255,217,77,0.95)';
    roundRect(ctx, 380, 300, 520, 90, 14); ctx.fill();
    text(ctx, '★ MASTER HERBALIST ★', 640, 330, 24, '#2c4423', 'center', true);
    text(ctx, 'Five stars! The whole town buys your herbs.', 640, 362, 14, '#2c4423', 'center');
  }

  // Watering can in hand follows the cursor.
  if (state.tool === 'water' && ui.mouse) {
    drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 6, 1);
  }
  if (state.tool === 'seed' && ui.mouse) {
    const herb = herbById(state.selectedSeed);
    if (herb) drawPlant(ctx, herb, 1, ui.mouse.x, ui.mouse.y, 0.9, false);
  }
}
