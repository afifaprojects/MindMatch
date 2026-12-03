const KEY = 'mindmatch-v1';

export function loadData() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      best: value.best && typeof value.best === 'object' ? value.best : {},
      stats: value.stats && typeof value.stats === 'object' ? value.stats : { played: 0, wins: 0, bestStreak: 0 },
      leaderboard: Array.isArray(value.leaderboard) ? value.leaderboard : [],
      daily: value.daily && typeof value.daily === 'object' ? value.daily : {},
    };
  } catch { return { best: {}, stats: { played: 0, wins: 0, bestStreak: 0 }, leaderboard: [], daily: {} }; }
}

export function saveData(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* Storage can be unavailable in private browsing. */ }
}
