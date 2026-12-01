// The garden itself: plots, soil moisture, planting, watering, growth across
// days, wilting, harvest and buying new plots.
import { herbById, growthStage } from './herbs.js';
import { seasonOfDay, weatherForDay, WEATHER } from './weather.js';
import { priceFor } from './market.js';

export const PLOT_COUNT = 12;
export const PLOT_UNLOCK_COST = [0, 0, 0, 0, 0, 0, 40, 40, 80, 80, 140, 140];

export function newPlot(unlocked) {
  return { unlocked, herbId: null, progress: 0, moisture: 55, dryDays: 0, wilted: false };
}

export function newGarden() {
  return Array.from({ length: PLOT_COUNT }, (_, i) => newPlot(i < 6));
}

// Can this herb be planted right now? (Season must suit it.)
export function plantableNow(herb, day) {
  return herb.seasons.includes(seasonOfDay(day));
}

export function plant(state, plotIndex, herbId) {
  const plot = state.plots[plotIndex];
  const herb = herbById(herbId);
  if (!plot || !plot.unlocked || plot.herbId || !herb) return 'That bed is not free.';
  if ((state.seeds[herbId] || 0) < 1) return `No ${herb.name} seeds left — buy some first.`;
  if (!plantableNow(herb, state.day)) return `${herb.name} will not grow this season.`;
  state.seeds[herbId] -= 1;
  plot.herbId = herbId;
  plot.progress = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.moisture = Math.max(plot.moisture, 40);
  state.stats.planted += 1;
  return `Planted ${herb.name}. Keep it watered!`;
}

export function water(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.unlocked) return 'That bed is locked.';
  if (!plot.herbId) {
    plot.moisture = Math.min(100, plot.moisture + 30);
    return 'Watered the empty soil.';
  }
  plot.moisture = Math.min(100, plot.moisture + 45);
  if (plot.wilted) {
    plot.wilted = false;
    plot.dryDays = 0;
    return 'Watered — the wilted plant perks up!';
  }
  return `Watered the ${herbById(plot.herbId).name}.`;
}

export function harvest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.herbId) return 'Nothing to harvest here.';
  if (growthStage(plot.progress) < 4) return 'Not ripe yet — give it another day.';
  const herb = herbById(plot.herbId);
  state.basket[herb.id] = (state.basket[herb.id] || 0) + 1;
  state.stats.harvested += 1;
  // Harvest streak: picking ripe herbs on the same day builds a streak, and
  // every third pick of the day earns a 5-coin Green Thumb bonus.
  if (state.stats.streakDay !== state.day) {
    state.stats.streak = 0;
    state.stats.streakDay = state.day;
  }
  state.stats.streak += 1;
  state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.streak);
  let bonus = '';
  if (state.stats.streak % 3 === 0) {
    state.coins += 5;
    state.stats.earned += 5;
    bonus = ' Green Thumb bonus +5c!';
  }
  plot.herbId = null;
  plot.progress = 0;
  plot.wilted = false;
  plot.dryDays = 0;
  return `Harvested ${herb.name} — into the basket! (streak ${state.stats.streak})${bonus}`;
}

export function unlockPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.unlocked) return 'Already open.';
  const cost = PLOT_UNLOCK_COST[plotIndex];
  if (state.coins < cost) return `Need ${cost} coins to clear that bed.`;
  state.coins -= cost;
  plot.unlocked = true;
  plot.moisture = 55;
  return `Cleared a new bed for ${cost} coins!`;
}

// Sell harvested herbs at today's market price.
export function sell(state, herbId, qty) {
  const have = state.basket[herbId] || 0;
  if (have < 1) return 'Nothing to sell.';
  const n = Math.min(qty, have);
  const price = priceFor(state.seed, state.day, herbId);
  const earned = n * price;
  state.basket[herbId] -= n;
  state.coins += earned;
  state.stats.earned += earned;
  return `Sold ${n}× ${herbById(herbId).name} for ${earned} coins.`;
}

export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(state.basket)) {
    const n = state.basket[id];
    if (!n) continue;
    total += n * priceFor(state.seed, state.day, id);
    count += n;
    state.basket[id] = 0;
  }
  if (!count) return 'The basket is empty.';
  state.coins += total;
  state.stats.earned += total;
  return `Sold the whole basket: ${count} herbs for ${total} coins!`;
}

// Advance one day: weather dries or waters the soil, watered plants grow,
// dry plants stall and may wilt, orders age, and a fresh order may arrive.
export function endDay(state) {
  const weather = weatherForDay(state.seed, state.day);
  const w = WEATHER[weather];
  for (const plot of state.plots) {
    if (!plot.unlocked) continue;
    plot.moisture = Math.max(0, Math.min(100, plot.moisture - w.dry + w.rain));
    if (!plot.herbId) continue;
    const herb = herbById(plot.herbId);
    if (plot.moisture > 20) {
      const seasonBoost = herb.seasons.includes(seasonOfDay(state.day)) ? 1 : 0.5;
      plot.progress = Math.min(1, plot.progress + seasonBoost / herb.days);
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) plot.wilted = true;
    }
  }
  state.day += 1;
  state.dayTimer = state.dayLength;
  state.weather = weatherForDay(state.seed, state.day);
  // Orders age; expired ones cost a little reputation.
  for (const order of state.orders) order.daysLeft -= 1;
  const expired = state.orders.filter((o) => o.daysLeft <= 0);
  if (expired.length) {
    state.rep = Math.max(0, state.rep - 0.1 * expired.length);
    state.message = `${expired.length} order${expired.length > 1 ? 's' : ''} expired — the town is less impressed.`;
  }
  state.orders = state.orders.filter((o) => o.daysLeft > 0);
  return weather;
}

// Deliver an order from the basket: coins plus reputation.
export function deliverOrder(state, orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return 'That order is gone.';
  if ((state.basket[order.herbId] || 0) < order.qty) {
    return `Need ${order.qty}× ${herbById(order.herbId).name} in the basket first.`;
  }
  state.basket[order.herbId] -= order.qty;
  state.coins += order.reward;
  state.rep = Math.min(5, state.rep + 0.25);
  state.stats.earned += order.reward;
  state.stats.orders += 1;
  state.orders = state.orders.filter((o) => o.id !== orderId);
  return `Order delivered! +${order.reward} coins, the town loves you.`;
}
