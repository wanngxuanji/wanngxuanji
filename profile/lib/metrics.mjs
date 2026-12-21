const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      current: { count: 0, start: null, end: null },
      longest: { count: 0, start: null, end: null },
    };
  }

  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  for (const day of days) {
    if (day.count > 0) {
      if (runCount === 0) runStart = day.date;
      runCount++;
      if (runCount > longest.count) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  // Current streak: count backward from last day; if today is 0, check starting from yesterday
  let idx = days.length - 1;
  if (days[idx].count === 0 && idx > 0) {
    idx--;
  }
  let curCount = 0;
  let curEnd = null;
  let curStart = null;
  while (idx >= 0 && days[idx].count > 0) {
    if (curCount === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curCount++;
    idx--;
  }

  return {
    current: { count: curCount, start: curStart, end: curEnd },
    longest,
  };
}

export function aggregateLanguages(repoNodes, maxEntries = 6) {
  if (!Array.isArray(repoNodes) || repoNodes.length === 0) return [];
  const totals = new Map();

  for (const repo of repoNodes) {
    const edges = repo?.languages?.edges ?? [];
    for (const edge of edges) {
      const name = edge?.node?.name;
      const size = Number(edge?.size ?? 0);
      if (!name || size <= 0) continue;
      totals.set(name, (totals.get(name) ?? 0) + size);
    }
  }

  const sorted = [...totals.entries()]
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);

  const totalBytes = sorted.reduce((acc, item) => acc + item.bytes, 0);
  if (totalBytes <= 0) return [];

  let grouped = sorted;
  if (sorted.length > maxEntries) {
    const top = sorted.slice(0, maxEntries);
    const otherBytes = sorted.slice(maxEntries).reduce((acc, item) => acc + item.bytes, 0);
    grouped = [...top, { name: 'Other', bytes: otherBytes }];
  }

  // Largest-remainder rounding so integer percentages sum cleanly to 100
  const exact = grouped.map((item) => {
    const raw = (item.bytes / totalBytes) * 100;
    const floor = Math.floor(raw);
    return { ...item, floor, remainder: raw - floor };
  });

  let remaining = 100 - exact.reduce((acc, item) => acc + item.floor, 0);
  const byRemainder = [...exact].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remaining; i++) {
    byRemainder[i % byRemainder.length].floor += 1;
  }

  return exact
    .filter((item) => item.floor > 0)
    .map((item) => ({
      name: item.name,
      percent: item.floor,
      bytes: item.bytes,
    }));
}

export function logBarBlocks(value, maxRef = 100, maxBlocks = 10) {
  const safeVal = Number(value ?? 0);
  if (!Number.isFinite(safeVal) || safeVal <= 0) return 0;
  const safeMax = Math.max(1, Number(maxRef ?? 100), safeVal);
  const ratio = Math.log10(safeVal + 1) / Math.log10(safeMax + 1);
  if (!Number.isFinite(ratio)) return 1;
  return Math.max(1, Math.min(maxBlocks, Math.round(ratio * maxBlocks)));
}

export function normalizeGraphQLUser(user, username) {
  const cc = user?.contributionsCollection ?? {};
  const cal = cc.contributionCalendar ?? {};
  const rawWeeks = cal.weeks ?? [];

  const weeks = rawWeeks.map((week) =>
    (week.contributionDays ?? []).map((day) => ({
      date: day.date,
      count: Number(day.contributionCount ?? 0),
      level: LEVEL_MAP[day.contributionLevel] ?? (day.contributionCount > 0 ? 1 : 0),
    }))
  );

  const flatDays = weeks.flat();
  const streaks = computeStreaks(flatDays);
  const repoNodes = user?.repositories?.nodes ?? [];
  const totalStars = repoNodes.reduce((acc, repo) => acc + Number(repo?.stargazerCount ?? 0), 0);
  const languages = aggregateLanguages(repoNodes, 6);

  return {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    username,
    stats: {
      commits:
        Number(cc.totalCommitContributions ?? 0) + Number(cc.restrictedContributionsCount ?? 0),
      prs: Number(cc.totalPullRequestContributions ?? 0),
      issues: Number(cc.totalIssueContributions ?? 0),
      stars: totalStars,
      repos: Number(user?.repositories?.totalCount ?? repoNodes.length),
      followers: Number(user?.followers?.totalCount ?? 0),
    },
    languages,
    calendar: {
      totalContributions: Number(cal.totalContributions ?? flatDays.reduce((a, d) => a + d.count, 0)),
      startDate: flatDays[0]?.date ?? null,
      endDate: flatDays[flatDays.length - 1]?.date ?? null,
      weeks,
    },
    streaks,
  };
}
