// The market stall: daily prices that drift, customer orders against the
// clock, and the keeper's reputation (stars) that unlocks rare seeds.
import { HERBS, herbById } from './herbs.js';
import { dayRandom } from './rng.js';

// Today's price for one herb: base price drifting -30%..+30%, seeded per day.
export function priceFor(seed, day, herbId) {
  const base = herbById(herbId).basePrice;
  const r = dayRandom(seed, day * 31 + herbId.length * 7)();
  return Math.max(2, Math.round(base * (0.7 + r * 0.6)));
}

export function allPrices(seed, day) {
  const out = {};
  for (const h of HERBS) out[h.id] = priceFor(seed, day, h.id);
  return out;
}

export function makeOrder(seed, day, slot) {
  const r = dayRandom(seed, day * 101 + slot * 17);
  const unlocked = HERBS.filter((h) => h.rep === 0 || true);
  const herb = unlocked[Math.floor(r() * unlocked.length)];
  const qty = 2 + Math.floor(r() * 3);
  const daysLeft = 2 + Math.floor(r() * 2);
  return {
    id: `o${day}-${slot}`,
    herbId: herb.id,
    qty,
    daysLeft,
    reward: Math.round(qty * herb.basePrice * 1.5),
  };
}

// Reputation in stars, 0..5. Orders move it; stars unlock rare seeds.
export function starsFor(rep) {
  return Math.max(0, Math.min(5, Math.floor(rep)));
}
