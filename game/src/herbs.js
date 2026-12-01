// Herb & Harvest — the herb catalogue. Every herb is an original creation for
// this game: its own name, look, seasons, schedule and price.
// days: days of watered growth to maturity. seasons: 0 Spring, 1 Summer,
// 2 Autumn, 3 Winter. rep: reputation stars needed before its seeds are sold.
export const HERBS = [
  {
    id: 'basil', name: 'Basil', seedCost: 6, basePrice: 12, days: 2,
    seasons: [0, 1], rep: 0, leaf: '#3fae5a', dark: '#227a35', flower: '#e8f7d8',
    blurb: 'Fast and friendly. The first herb every keeper learns.',
  },
  {
    id: 'mint', name: 'Mint', seedCost: 8, basePrice: 16, days: 3,
    seasons: [0, 1, 2], rep: 0, leaf: '#4ecb71', dark: '#1f8f46', flower: '#d8ffe2',
    blurb: 'Cool, quick and thirsty. Loves a rainy week.',
  },
  {
    id: 'thyme', name: 'Thyme', seedCost: 10, basePrice: 20, days: 3,
    seasons: [0, 1, 2, 3], rep: 0, leaf: '#7ba05b', dark: '#4c6b34', flower: '#f2e6ff',
    blurb: 'Hardy in every season. Slow to complain, quick to sell.',
  },
  {
    id: 'rosemary', name: 'Rosemary', seedCost: 14, basePrice: 28, days: 4,
    seasons: [0, 1, 2, 3], rep: 0, leaf: '#2e7d5b', dark: '#17573c', flower: '#cfe8ff',
    blurb: 'Woody needles, deep flavour. A winter-proof earner.',
  },
  {
    id: 'sage', name: 'Sage', seedCost: 18, basePrice: 38, days: 4,
    seasons: [2, 3], rep: 2, leaf: '#8fa98f', dark: '#5d7a5d', flower: '#e6d6f5',
    blurb: 'Soft grey leaves for cold days. Autumn and winter only.',
  },
  {
    id: 'lavender', name: 'Lavender', seedCost: 20, basePrice: 45, days: 5,
    seasons: [1, 2], rep: 2, leaf: '#6b8e6b', dark: '#436b43', flower: '#b678e8',
    blurb: 'Purple spikes that smell of summer. Worth the wait.',
  },
  {
    id: 'chamomile', name: 'Golden Chamomile', seedCost: 30, basePrice: 70, days: 6,
    seasons: [0, 1], rep: 3, leaf: '#5da24a', dark: '#35702a', flower: '#fff3b0',
    blurb: 'Rare golden cups. The market pays dearly for these.',
  },
];

export function herbById(id) {
  return HERBS.find((h) => h.id === id);
}

// Growth stage 0..4 from progress 0..1.
export function growthStage(progress) {
  if (progress <= 0) return 0;
  if (progress < 0.3) return 1;
  if (progress < 0.6) return 2;
  if (progress < 1) return 3;
  return 4;
}

export const STAGE_NAMES = ['Seeded', 'Sprout', 'Growing', 'Bushy', 'Ready!'];
