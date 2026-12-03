import { describe, expect, it } from 'vitest';
import { calculateScore, createDeck, createInitialState, createSeededRandom, DIFFICULTIES, gameReducer, getDailySeed, isMatch } from './gameLogic';

describe('MINDMATCH game rules', () => {
  it.each([['easy',16],['medium',20],['hard',36]])('creates a complete %s deck', (difficulty, length) => {
    const deck = createDeck(difficulty, createSeededRandom('test'));
    expect(deck).toHaveLength(length);
    expect(new Set(deck.map(card => card.pair)).size).toBe(length / 2);
  });
  it('recognizes a pair and rejects an unmatched pair', () => {
    expect(isMatch({id:'a',pair:1},{id:'b',pair:1})).toBe(true);
    expect(isMatch({id:'a',pair:1},{id:'b',pair:2})).toBe(false);
  });
  it('calculates a bounded score from pairs, moves, and time', () => {
    expect(calculateScore({ matchedPairs: 4, moves: 6, secondsLeft: 30 })).toBe(430);
    expect(calculateScore({ matchedPairs: 1, moves: 50, secondsLeft: 0 })).toBe(0);
  });
  it('counts a move only after the second card and resolves matches to victory', () => {
    const deck = [{id:'a',pair:0,symbol:'x'},{id:'b',pair:0,symbol:'x'}];
    let state = createInitialState('easy', deck);
    state = gameReducer(state, {type:'FLIP',id:'a'});
    expect(state.moves).toBe(0);
    state = gameReducer(state, {type:'FLIP',id:'b'});
    expect(state.moves).toBe(1);
    state = gameReducer(state, {type:'RESOLVE'});
    expect(state.status).toBe('won');
    expect(state.matched).toHaveLength(2);
  });
  it('blocks a third flip and expires the timer', () => {
    let state = {...createInitialState('easy', [{id:'a',pair:0},{id:'b',pair:1},{id:'c',pair:2}]), secondsLeft:1};
    state = gameReducer(state, {type:'FLIP',id:'a'});
    state = gameReducer(state, {type:'FLIP',id:'b'});
    const blocked = gameReducer(state, {type:'FLIP',id:'c'});
    expect(blocked.flipped).toEqual(['a','b']);
    expect(gameReducer(state,{type:'TICK'}).status).toBe('lost');
    expect(DIFFICULTIES.hard.rows * DIFFICULTIES.hard.cols).toBe(36);
  });
  it('generates a stable daily challenge seed', () => {
    expect(getDailySeed(new Date(2026, 0, 2))).toBe('2026-01-02');
  });
});
