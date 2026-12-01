// Seasons, the calendar and the weather. A season lasts 7 days; the year runs
// Spring, Summer, Autumn, Winter and then starts again.
import { dayRandom } from './rng.js';

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', icon: 'bloom' },
  { name: 'Summer', color: '#f2b134', icon: 'sun' },
  { name: 'Autumn', color: '#d97b2f', icon: 'leaf' },
  { name: 'Winter', color: '#7fb3d5', icon: 'snow' },
];

export const DAYS_PER_SEASON = 7;

export function seasonOfDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % 4;
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Weather for a day, rolled from the seed so replays match: sunny, cloudy or
// rain. Rain waters every bed; sun dries the soil out.
export function weatherForDay(seed, day) {
  const r = dayRandom(seed, day)();
  if (r < 0.5) return 'sunny';
  if (r < 0.75) return 'cloudy';
  return 'rain';
}

export const WEATHER = {
  sunny: { label: 'Sunny', dry: 26, rain: 0 },
  cloudy: { label: 'Cloudy', dry: 15, rain: 0 },
  rain: { label: 'Rainy', dry: 6, rain: 38 },
};
