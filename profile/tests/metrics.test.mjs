import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { computeStreaks, aggregateLanguages, logBarBlocks, normalizeGraphQLUser } from '../lib/metrics.mjs';
import { getSampleData } from '../lib/sample-data.mjs';

test('computeStreaks handles empty, single-day, and multi-day streaks cleanly', () => {
  assert.equal(computeStreaks([]).longest.count, 0);
  assert.equal(computeStreaks([]).current.count, 0);
  const days = [
    { date: '2026-12-16', count: 2 },
    { date: '2026-12-17', count: 4 },
    { date: '2026-12-18', count: 1 },
    { date: '2026-12-19', count: 0 },
    { date: '2026-12-20', count: 3 },
    { date: '2026-12-21', count: 0 },
  ];
  const s = computeStreaks(days);
  assert.equal(s.longest.count, 3);
  assert.equal(s.longest.start, '2026-12-16');
  assert.equal(s.longest.end, '2026-12-18');
  assert.equal(s.current.count, 1);
  assert.equal(s.current.start, '2026-12-20');
  assert.equal(s.current.end, '2026-12-20');
});

test('aggregateLanguages sums to exactly 100% and handles empty repos', () => {
  assert.deepEqual(aggregateLanguages([]), []);
  const langs = aggregateLanguages([
    {
      languages: {
        edges: [
          { size: 333, node: { name: 'Python' } },
          { size: 333, node: { name: 'JavaScript' } },
          { size: 333, node: { name: 'CSS' } },
        ],
      },
    },
  ]);
  const sum = langs.reduce((acc, l) => acc + l.percent, 0);
  assert.equal(sum, 100);
  assert.equal(langs.length, 3);
});

test('logBarBlocks handles 0, small, and large counts without NaN', () => {
  assert.equal(logBarBlocks(0, 500, 10), 0);
  assert.ok(logBarBlocks(1, 500, 10) >= 1);
  assert.ok(logBarBlocks(2, 500, 10) < logBarBlocks(500, 500, 10));
  assert.equal(logBarBlocks(500, 500, 10), 10);
  assert.equal(logBarBlocks(0, 0, 10), 0);
});

test('normalizeGraphQLUser produces non-sample structured output', () => {
  const mockUser = {
    followers: { totalCount: 5 },
    contributionsCollection: {
      totalCommitContributions: 42,
      restrictedContributionsCount: 150,
      totalPullRequestContributions: 3,
      totalIssueContributions: 7,
      contributionCalendar: {
        totalContributions: 52,
        weeks: [
          {
            contributionDays: [
              { date: '2026-12-20', contributionCount: 2, contributionLevel: 'SECOND_QUARTILE' },
              { date: '2026-12-21', contributionCount: 5, contributionLevel: 'FOURTH_QUARTILE' },
            ],
          },
        ],
      },
    },
    repositories: {
      totalCount: 4,
      nodes: [
        {
          stargazerCount: 2,
          languages: { edges: [{ size: 800, node: { name: 'Python' } }, { size: 200, node: { name: 'PowerShell' } }] },
        },
      ],
    },
  };
  const out = normalizeGraphQLUser(mockUser, 'wanngxuanji');
  assert.equal(out.isSample, false);
  assert.equal(out.stats.commits, 192);
  assert.equal(out.stats.stars, 2);
  assert.equal(out.stats.repos, 4);
  assert.equal(out.streaks.longest.count, 2);
  assert.equal(out.languages[0].name, 'Python');
  assert.equal(out.languages[0].percent, 80);
});

test('getSampleData returns 53 weeks and isSample=true', () => {
  const sample = getSampleData('wanngxuanji');
  assert.equal(sample.isSample, true);
  assert.equal(sample.calendar.weeks.length, 53);
  assert.equal(sample.languages.reduce((s, l) => s + l.percent, 0), 100);
  assert.ok(sample.streaks.longest.count >= 7);
});

test('fetch.mjs prints a message and exits 0 when neither PROFILE_TOKEN nor GITHUB_TOKEN is set', () => {
  const env = { ...process.env };
  delete env.GITHUB_TOKEN;
  delete env.PROFILE_TOKEN;
  const out = execFileSync(process.execPath, ['profile/fetch.mjs'], { env, encoding: 'utf8' });
  assert.match(out, /GITHUB_TOKEN|PROFILE_TOKEN/i);
});
