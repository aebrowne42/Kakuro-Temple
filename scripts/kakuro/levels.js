// The levels for new puzzles. A level is not about size: it says which strategies are enough, and which of them you cannot do without.
// `loose`: how many ways a clue has on average (see `tighten` in generator.js). `longest`: the longest run. `dark`: how much of the pattern is dark.
// `patience`: how long the generator repairs a puzzle before it begins with a new one. Long runs and much patience make the hard levels slow.

const EASY = ['single', 'last', 'fixed', 'left', 'home'], BRIDGE = [...EASY, 'slack', 'must', 'partner'], MEDIUM = [...BRIDGE, 'pair', 'reserved', 'area'];

export const LEVELS = [
  { id: 'easy', name: 'Easy', about: 'Fixed sums and crossings', allow: EASY, need: [], loose: 1.6, longest: 4, dark: 0.3 },
  { id: 'bridge', name: 'Bridge', about: 'Adds slack and partners', allow: BRIDGE, need: ['slack', 'partner'], loose: 2.2, longest: 5, dark: 0.3 },
  { id: 'medium', name: 'Medium', about: 'Adds area sums, certain digits and pairs', allow: MEDIUM, need: ['must', 'pair', 'reserved', 'area'], loose: 2.6, longest: 5, dark: 0.3 },
  { id: 'tough', name: 'Tough', about: 'Some runs need a list', allow: [...MEDIUM, 'list'], need: ['list'], loose: 2.9, longest: 6, dark: 0.29 },
  { id: 'hard', name: 'Hard', about: 'Long lists, digit by digit', allow: [...MEDIUM, 'list', 'seat'], need: ['seat'], loose: 3.3, longest: 6, dark: 0.3, patience: 20 },
  { id: 'expert', name: 'Expert', about: 'Needs big area sums', allow: [...MEDIUM, 'list', 'seat', 'areas'], need: ['areas'], loose: 3.3, longest: 5, dark: 0.32, patience: 15 },
];

export const SIZES = [{ name: '6 × 6', cells: 6 }, { name: '8 × 8', cells: 8 }, { name: '10 × 10', cells: 10 }];
