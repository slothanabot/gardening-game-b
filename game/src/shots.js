// Deterministic screenshot scenes: ?shot=cover|growing|market|harvest builds a
// mid-game state from the seeded RNG, so the same URL always renders the same
// garden. These are renders of the game's own code, not edits or composites.
import { makeOrder } from './market.js';

function setPlot(state, i, herbId, progress, moisture) {
  const p = state.plots[i];
  p.unlocked = true;
  p.herbId = herbId;
  p.progress = progress;
  p.moisture = moisture;
  p.wilted = false;
  p.dryDays = 0;
}

export function applyShot(state, shot) {
  if (!shot) return;
  state.tool = 'water';
  state.selectedSeed = 'basil';
  if (shot === 'cover') {
    // A thriving summer garden: crops at every stage, one bed ready.
    state.day = 9;
    state.coins = 148;
    state.rep = 2.4;
    state.seeds = { basil: 4, mint: 3, thyme: 2, rosemary: 1, sage: 0, lavender: 1, chamomile: 0 };
    state.basket = { basil: 2, mint: 1, thyme: 0, rosemary: 0, sage: 0, lavender: 0, chamomile: 0 };
    setPlot(state, 0, 'basil', 1, 82);
    setPlot(state, 1, 'mint', 0.45, 64);
    setPlot(state, 2, 'thyme', 0.8, 58);
    setPlot(state, 3, 'rosemary', 0.25, 74);
    setPlot(state, 4, 'basil', 0.15, 48);
    setPlot(state, 5, 'lavender', 0.62, 70);
    setPlot(state, 6, null, 0, 55);
    state.plots[6].herbId = null;
    setPlot(state, 7, null, 0, 55);
    state.plots[7].herbId = null;
    state.orders = [makeOrder(state.seed, 9, 0), makeOrder(state.seed, 9, 1)];
    state.message = 'Summer sun! The basil is ready — harvest it before the market closes.';
    state.hint = 'Watering can in hand: click a bed to water it. Ripe beds glow gold.';
  } else if (shot === 'growing') {
    // Rainy spring morning: young crops, rain watering the beds.
    state.day = 4;
    state.coins = 86;
    state.rep = 0.6;
    state.weather = 'rain';
    state.seeds = { basil: 5, mint: 4, thyme: 1, rosemary: 0, sage: 0, lavender: 0, chamomile: 0 };
    state.basket = { basil: 0, mint: 0, thyme: 0, rosemary: 0, sage: 0, lavender: 0, chamomile: 0 };
    setPlot(state, 0, 'basil', 0.12, 95);
    setPlot(state, 1, 'basil', 0.35, 92);
    setPlot(state, 2, 'mint', 0.55, 88);
    setPlot(state, 3, 'thyme', 0.28, 90);
    setPlot(state, 4, 'mint', 0.05, 96);
    setPlot(state, 5, null, 0, 80);
    state.plots[5].herbId = null;
    state.orders = [makeOrder(state.seed, 4, 0)];
    state.message = 'Rain is falling — every bed drinks for free today.';
    state.hint = 'Rain waters all beds. Sunny days dry the soil fast — keep the can ready.';
  } else if (shot === 'market') {
    // Market day: a full basket, strong prices, orders waiting to be filled.
    state.day = 16;
    state.coins = 324;
    state.rep = 3.1;
    state.seeds = { basil: 2, mint: 2, thyme: 3, rosemary: 2, sage: 1, lavender: 2, chamomile: 1 };
    state.basket = { basil: 6, mint: 4, thyme: 3, rosemary: 2, sage: 2, lavender: 1, chamomile: 0 };
    setPlot(state, 0, 'chamomile', 0.9, 66);
    setPlot(state, 1, 'lavender', 1, 60);
    setPlot(state, 2, 'sage', 0.7, 58);
    setPlot(state, 3, 'rosemary', 1, 72);
    setPlot(state, 4, 'basil', 0.4, 62);
    setPlot(state, 5, 'mint', 1, 55);
    state.orders = [makeOrder(state.seed, 16, 0), makeOrder(state.seed, 16, 1), makeOrder(state.seed, 16, 2)];
    state.message = 'The stall is busy! Sell the basket while prices are high.';
    state.hint = 'Click SELL WHOLE BASKET, or deliver an order for bonus coins and stars.';
  } else if (shot === 'harvest') {
    // Harvest time: several beds ripe at once, basket filling up.
    state.day = 12;
    state.coins = 210;
    state.rep = 1.8;
    state.seeds = { basil: 3, mint: 2, thyme: 2, rosemary: 1, sage: 0, lavender: 0, chamomile: 0 };
    state.basket = { basil: 3, mint: 2, thyme: 1, rosemary: 0, sage: 0, lavender: 0, chamomile: 0 };
    state.tool = 'harvest';
    setPlot(state, 0, 'basil', 1, 70);
    setPlot(state, 1, 'mint', 1, 64);
    setPlot(state, 2, 'thyme', 1, 58);
    setPlot(state, 3, 'rosemary', 0.85, 74);
    setPlot(state, 4, 'basil', 0.5, 66);
    setPlot(state, 5, 'mint', 0.3, 60);
    state.orders = [makeOrder(state.seed, 12, 0), makeOrder(state.seed, 12, 1)];
    state.message = 'Three beds are ripe! Harvest them, then sell at the stall.';
    state.hint = 'Harvest tool in hand: click a glowing READY bed to pick its herbs.';
  }
  state.dayTimer = state.dayLength * 0.6;
}
