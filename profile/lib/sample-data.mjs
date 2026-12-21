import { computeStreaks } from './metrics.mjs';

function seededRand(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function formatUtcDate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSampleData(username = 'wanngxuanji') {
  const rand = seededRand(20261221);
  const totalWeeks = 53;
  const totalDays = totalWeeks * 7;
  const endDate = new Date(Date.UTC(2026, 11, 21));
  const startDate = new Date(endDate.getTime() - (totalDays - 1) * 86400000);

  const flatDays = [];
  for (let i = 0; i < totalDays; i++) {
    const dt = new Date(startDate.getTime() + i * 86400000);
    const date = formatUtcDate(dt);
    let count = 0;

    // Deterministic showcase longest streak (21 consecutive days in autumn)
    if (i >= 250 && i <= 270) {
      count = 2 + Math.floor(rand() * 9);
    } else if (i >= totalDays - 7 && i < totalDays) {
      // Deterministic 7-day active streak up to today
      count = 1 + Math.floor(rand() * 6);
    } else {
      const roll = rand();
      if (roll > 0.56) count = 1 + Math.floor(rand() * 2);
      if (roll > 0.78) count = 3 + Math.floor(rand() * 4);
      if (roll > 0.91) count = 7 + Math.floor(rand() * 7);
    }

    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
    flatDays.push({ date, count, level });
  }

  const weeks = [];
  for (let w = 0; w < totalWeeks; w++) {
    weeks.push(flatDays.slice(w * 7, w * 7 + 7));
  }

  const totalContributions = flatDays.reduce((sum, d) => sum + d.count, 0);
  const streaks = computeStreaks(flatDays);

  return {
    isSample: true,
    fetchedAt: 'sample',
    username,
    stats: {
      commits: 318,
      prs: 14,
      issues: 9,
      stars: 24,
      repos: 8,
      followers: 12,
    },
    languages: [
      { name: 'Python', percent: 52, bytes: 520000 },
      { name: 'JavaScript', percent: 24, bytes: 240000 },
      { name: 'HTML', percent: 9, bytes: 90000 },
      { name: 'CSS', percent: 7, bytes: 70000 },
      { name: 'PowerShell', percent: 5, bytes: 50000 },
      { name: 'Shell', percent: 3, bytes: 30000 },
    ],
    calendar: {
      totalContributions,
      startDate: flatDays[0].date,
      endDate: flatDays[flatDays.length - 1].date,
      weeks,
    },
    streaks,
  };
}
