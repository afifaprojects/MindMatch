export const DIFFICULTIES = {
  easy: { label: 'Easy', rows: 4, cols: 4, seconds: 90 },
  medium: { label: 'Medium', rows: 4, cols: 5, seconds: 120 },
  hard: { label: 'Hard', rows: 6, cols: 6, seconds: 180 },
};

export const SYMBOLS = ['🍋','🍉','🍓','🍊','🍇','🍒','🥝','🍍','🥑','🍑','🫐','🥥','🌶️','🥕','🍄','🌽','🥨','🍪'];

export function createDeck(difficulty = 'easy', random = Math.random) {
  const { rows, cols } = DIFFICULTIES[difficulty] ?? DIFFICULTIES.easy;
  const count = rows * cols / 2;
  const selected = [...SYMBOLS].sort(() => random() - 0.5).slice(0, count);
  return selected.flatMap((symbol, pair) => [
    { id: `${pair}-a`, pair, symbol }, { id: `${pair}-b`, pair, symbol },
  ]).sort(() => random() - 0.5);
}

export const isMatch = (first, second) => Boolean(first && second && first.id !== second.id && first.pair === second.pair);

export function calculateScore({ matchedPairs, moves, secondsLeft }) {
  return Math.max(0, matchedPairs * 100 + Math.max(0, secondsLeft) * 2 - moves * 5);
}

export function getDailySeed(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSeededRandom(seed) {
  let value = [...String(seed)].reduce((acc, char) => ((acc * 31 + char.charCodeAt(0)) >>> 0), 7);
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
}

export function createInitialState(difficulty = 'easy', deck = createDeck(difficulty)) {
  return { deck, flipped: [], matched: [], moves: 0, secondsLeft: DIFFICULTIES[difficulty]?.seconds ?? 90, status: 'playing' };
}

export function gameReducer(state, action) {
  switch (action.type) {
    case 'NEW': return createInitialState(action.level, action.deck);
    case 'FLIP': {
      if (state.status !== 'playing' || state.flipped.length >= 2 || state.flipped.includes(action.id) || state.matched.includes(action.id)) return state;
      const flipped = [...state.flipped, action.id];
      return { ...state, flipped, moves: flipped.length === 2 ? state.moves + 1 : state.moves };
    }
    case 'RESOLVE': {
      if (state.flipped.length !== 2) return state;
      const [a, b] = state.flipped.map(id => state.deck.find(card => card.id === id));
      if (isMatch(a, b)) {
        const matched = [...state.matched, a.id, b.id];
        return { ...state, flipped: [], matched, status: matched.length === state.deck.length ? 'won' : 'playing' };
      }
      return { ...state, flipped: [] };
    }
    case 'TICK': {
      if (state.status !== 'playing') return state;
      const secondsLeft = Math.max(0, state.secondsLeft - 1);
      return { ...state, secondsLeft, status: secondsLeft === 0 ? 'lost' : 'playing' };
    }
    case 'PAUSE': return state.status === 'playing' ? { ...state, status: 'paused' } : state;
    case 'RESUME': return state.status === 'paused' ? { ...state, status: 'playing' } : state;
    default: return state;
  }
}
