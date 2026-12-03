import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { calculateScore, createDeck, createInitialState, createSeededRandom, DIFFICULTIES, gameReducer, getDailySeed } from './gameLogic';
import { loadData, saveData } from './storage';

function Icon({ name }) {
  const paths = { sound: <><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></>, mute: <><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m17 9 5 6m0-6-5 6"/></>, pause: <><path d="M8 5h3v14H8zM15 5h3v14h-3z"/></>, play: <path d="m8 5 12 7-12 7z"/>, refresh: <><path d="M20 7v5h-5"/><path d="M20 12a8 8 0 1 1-2.3-5.7L20 9"/></>, back: <><path d="m15 18-6-6 6-6"/><path d="M9 12h12"/></> };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Card({ card, revealed, matched, disabled, onClick }) {
  return <button className={`memory-card ${revealed ? 'is-revealed' : ''} ${matched ? 'is-matched' : ''}`} onClick={onClick} disabled={disabled || matched} aria-label={revealed || matched ? `Card ${card.symbol}` : 'Hidden card'} aria-pressed={revealed || matched}>
    <span className="card-face card-front"><span className="card-mark">m</span><span className="card-spark">✳</span></span>
    <span className="card-face card-back">{card.symbol}</span>
  </button>;
}

function App() {
  const [data, setData] = useState(loadData);
  const [screen, setScreen] = useState('home');
  const [difficulty, setDifficulty] = useState('easy');
  const [daily, setDaily] = useState(false);
  const [sound, setSound] = useState(true);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [state, dispatch] = useReducer(gameReducer, null, () => createInitialState());
  const audio = useRef(null);
  const { deck, flipped, matched, moves, secondsLeft, status } = state;
  const pairs = deck.length / 2;
  const score = calculateScore({ matchedPairs: matched.length / 2, moves, secondsLeft });

  useEffect(() => { saveData(data); }, [data]);
  useEffect(() => {
    if (status !== 'playing' || screen !== 'game') return;
    const timer = window.setInterval(() => dispatch({ type: 'TICK' }), 1000);
    return () => window.clearInterval(timer);
  }, [status, screen]);
  useEffect(() => {
    if (flipped.length !== 2) return;
    const first = deck.find(card => card.id === flipped[0]);
    const second = deck.find(card => card.id === flipped[1]);
    if (first?.pair === second?.pair) {
      playTone(true);
      const timeout = window.setTimeout(() => dispatch({ type: 'RESOLVE' }), 420);
      return () => window.clearTimeout(timeout);
    }
    playTone(false);
    const timeout = window.setTimeout(() => dispatch({ type: 'RESOLVE' }), 900);
    return () => window.clearTimeout(timeout);
  }, [flipped, deck]);
  useEffect(() => {
    if (status !== 'won' && status !== 'lost') return;
    const result = { difficulty: daily ? 'daily' : difficulty, score, moves, time: DIFFICULTIES[difficulty].seconds - secondsLeft, date: new Date().toISOString() };
    setData(prev => {
      const best = { ...prev.best, [result.difficulty]: Math.max(prev.best[result.difficulty] || 0, score) };
      const leaderboard = [...prev.leaderboard, result].sort((a, b) => b.score - a.score).slice(0, 10);
      const stats = { ...prev.stats, played: prev.stats.played + 1, wins: prev.stats.wins + (status === 'won' ? 1 : 0) };
      const dailyScores = { ...prev.daily, [getDailySeed()]: status === 'won' ? score : prev.daily[getDailySeed()] || 0 };
      return { ...prev, best, stats, leaderboard, daily: dailyScores };
    });
  }, [status]);

  const playTone = useCallback((match) => {
    if (!sound) return;
    try {
      audio.current ??= new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audio.current;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = match ? 660 : 220;
      gain.gain.setValueAtTime(0.045, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
      oscillator.connect(gain); gain.connect(ctx.destination); oscillator.start(); oscillator.stop(ctx.currentTime + 0.14);
    } catch { /* Audio is an optional enhancement. */ }
  }, [sound]);

  function startGame(level = difficulty, isDaily = false) {
    const challenge = isDaily;
    const deck = challenge ? createDeck('medium', createSeededRandom(getDailySeed())) : createDeck(level);
    setDifficulty(challenge ? 'medium' : level); setDaily(challenge);
    dispatch({ type: 'NEW', level: challenge ? 'medium' : level, deck });
    setScreen('game');
  }
  function restart() { startGame(difficulty, daily); }
  function flip(id) { dispatch({ type: 'FLIP', id }); }
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const progress = Math.round(matched.length / deck.length * 100);

  if (screen === 'home') return <main className="app-shell home-shell">
    <header className="topbar"><a className="brand" href="#home" onClick={e => e.preventDefault()}><span className="brand-icon">m</span> MINDMATCH</a><button className="icon-button" onClick={() => setSound(v => !v)} aria-label={sound ? 'Mute sound' : 'Enable sound'}><Icon name={sound ? 'sound' : 'mute'} /></button></header>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot"/> A LITTLE PLAY GOES A LONG WAY</div><h1>Give your brain<br/>a <span>happy workout.</span></h1><p className="hero-description">Flip, focus, and find your matches. A feel-good memory game made for your next little break.</p>
        <div className="feature-row"><div className="feature-icon purple">✦</div><div><strong>Find every pair</strong><small>Match cards before the clock runs out</small></div></div>
        <div className="feature-row"><div className="feature-icon mint">◷</div><div><strong>Beat your best</strong><small>Play smarter, move faster, score higher</small></div></div>
        <button className="primary-button hero-cta" onClick={() => startGame(difficulty)}>Let’s play <span>↗</span></button>
      </div>
      <div className="hero-art" aria-label="Decorative sample memory cards"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="float-note note-one">+ 100</div><div className="float-note note-two">✦</div>
        <div className="art-cards"><div className="art-card art-a">🍋</div><div className="art-card art-b">🍓</div><div className="art-card art-c"><span className="card-mark">m</span></div><div className="art-card art-d">🍋</div><div className="art-card art-e"><span className="card-mark">m</span></div></div><div className="art-caption"><span className="caption-stars">✦ ✦ ✦</span> YOUR NEXT FAVORITE BREAK</div>
      </div>
    </section>
    <section className="setup-section"><div className="section-heading"><div><div className="eyebrow">PICK YOUR PACE</div><h2>How sharp are you feeling?</h2></div><span className="setup-note">You can change this anytime</span></div>
      <div className="difficulty-grid">{Object.entries(DIFFICULTIES).map(([key, value], i) => <button className={`difficulty-card ${difficulty === key ? 'selected' : ''}`} key={key} onClick={() => setDifficulty(key)}><div className={`difficulty-icon diff-${key}`}>{['✳','▦','✣'][i]}</div><div className="difficulty-text"><strong>{value.label}</strong><small>{value.rows} × {value.cols} cards <span>·</span> {Math.floor(value.seconds / 60)} min</small></div><span className="radio-dot"/></button>)}</div>
      <button className="daily-card" onClick={() => startGame('medium', true)}><span className="daily-icon">✦</span><span className="daily-copy"><strong>Daily challenge</strong><small>A fresh board every day. Can you beat it?</small></span><span className="daily-arrow">↗</span></button>
    </section>
    <section className="record-row"><div><span className="record-icon">♛</span><span><strong>Your best</strong><small>{data.best[difficulty] ? `${data.best[difficulty].toLocaleString()} points · ${DIFFICULTIES[difficulty].label}` : 'Your personal best is waiting'}</small></span></div><div><span className="record-icon mint-record">↗</span><span><strong>Games played</strong><small>{data.stats.played} games · {data.stats.wins} wins</small></span></div><button className="record-link" onClick={() => setShowLeaderboard(true)}><span className="record-icon amber-record">☷</span><span><strong>Leaderboard</strong><small>{data.leaderboard.length ? `Top score ${data.leaderboard[0].score.toLocaleString()}` : 'Make your mark'}</small></span></button></section>
    {showLeaderboard && <div className="modal-backdrop" onClick={() => setShowLeaderboard(false)}><section className="leaderboard-modal" role="dialog" aria-modal="true" aria-labelledby="leaderboard-title" onClick={event => event.stopPropagation()}><button className="modal-close" onClick={() => setShowLeaderboard(false)} aria-label="Close leaderboard">×</button><div className="eyebrow">THE HALL OF FOCUS</div><h2 id="leaderboard-title">Leaderboard</h2><p>Your top scores on this device.</p>{data.leaderboard.length ? <ol className="leaderboard-list">{data.leaderboard.map((entry, index) => <li key={`${entry.date}-${index}`}><span className="rank-number">{String(index + 1).padStart(2,'0')}</span><span className="rank-mode">{entry.difficulty === 'daily' ? 'Daily challenge' : `${DIFFICULTIES[entry.difficulty]?.label ?? 'Game'} mode`}<small>{new Date(entry.date).toLocaleDateString()}</small></span><strong>{entry.score.toLocaleString()}<small>POINTS</small></strong></li>)}</ol> : <div className="empty-leaderboard"><span>✦</span><strong>No scores yet</strong><span>Finish a game and your first score will appear here.</span></div>}<button className="primary-button" onClick={() => setShowLeaderboard(false)}>Sounds good</button></section></div>}
    <footer className="footer"><span>© 2026 MINDMATCH</span><span>TAKE A BREATH. MAKE A MATCH. ✦</span></footer>
  </main>;

  return <main className="app-shell game-shell">
    <header className="topbar game-topbar"><button className="back-button" onClick={() => setScreen('home')}><Icon name="back"/><span>Back</span></button><a className="brand" href="#game" onClick={e => e.preventDefault()}><span className="brand-icon">m</span> MINDMATCH</a><button className="icon-button" onClick={() => setSound(v => !v)} aria-label={sound ? 'Mute sound' : 'Enable sound'}><Icon name={sound ? 'sound' : 'mute'} /></button></header>
    <section className="game-layout"><div className="game-heading"><div><div className="eyebrow">{daily ? '✦ TODAY’S CHALLENGE' : `${DIFFICULTIES[difficulty].label.toUpperCase()} MODE`}</div><h1>Find your pairs<span className="heading-spark">✦</span></h1><p>Take your time. Trust your memory.</p></div><button className="text-button" onClick={restart}><Icon name="refresh"/> Restart</button></div>
      <div className="game-stats"><div className="stat"><small>MOVES</small><strong>{String(moves).padStart(2,'0')}</strong></div><div className={`stat timer-stat ${secondsLeft <= 15 ? 'urgent' : ''}`}><small>TIME LEFT</small><strong>{minutes}:{seconds}</strong></div><div className="stat"><small>SCORE</small><strong>{score.toLocaleString()}</strong></div><button className="pause-button" onClick={() => dispatch({type: status === 'paused' ? 'RESUME' : 'PAUSE'})}><Icon name={status === 'paused' ? 'play' : 'pause'}/><span>{status === 'paused' ? 'Resume' : 'Pause'}</span></button></div>
      <div className={`board-wrap ${difficulty === 'hard' ? 'board-hard' : ''}`}><div className={`board board-${difficulty}`} aria-label={`${difficulty} memory card game`}>
        {deck.map(card => <Card key={card.id} card={card} revealed={flipped.includes(card.id)} matched={matched.includes(card.id)} disabled={status !== 'playing' || flipped.length >= 2} onClick={() => flip(card.id)}/>)}</div>
        {status === 'paused' && <div className="board-overlay"><div className="overlay-card"><div className="overlay-symbol">Ⅱ</div><h2>Take a breather</h2><p>Your board is right where you left it.</p><button className="primary-button" onClick={() => dispatch({type:'RESUME'})}>Keep playing <span>↗</span></button></div></div>}
        {(status === 'won' || status === 'lost') && <div className="board-overlay"><div className="overlay-card"><div className="overlay-symbol">{status === 'won' ? '✦' : '◷'}</div><div className="eyebrow">{status === 'won' ? 'BEAUTIFULLY DONE' : 'TIME IS UP'}</div><h2>{status === 'won' ? 'You did it!' : 'Good game!'}</h2><p>{status === 'won' ? `You found all ${pairs} pairs in ${moves} moves.` : 'Every round makes your memory stronger.'}</p><div className="result-score"><strong>{score.toLocaleString()}</strong><span>POINTS</span></div>{data.best[daily ? 'daily' : difficulty] <= score && status === 'won' && <div className="new-best">✦ NEW PERSONAL BEST</div>}<button className="primary-button" onClick={restart}>Play again <span>↗</span></button><button className="subtle-button" onClick={() => setScreen('home')}>Back to home</button></div></div>}
      </div>
      <div className="progress-row"><span>PAIRS FOUND</span><div className="progress-track"><span style={{width:`${progress}%`}}/></div><strong>{matched.length / 2}<span> / {pairs}</span></strong></div>
      <div className="game-tip"><span>✦</span> Match two cards to reveal a pair. You’ve got this!</div>
    </section>
    <footer className="footer"><span>© 2026 MINDMATCH</span><span>TAKE A BREATH. MAKE A MATCH. ✦</span></footer>
  </main>;
}

export default App;
