import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { resolvePalette } from '../lib/palette.mjs';
import { validateSvgContent } from '../lib/svg.mjs';
import { getSampleData } from '../lib/sample-data.mjs';
import { renderStatsCard } from '../lib/cards/stats.mjs';
import { renderLanguagesCard } from '../lib/cards/languages.mjs';
import { renderProjectsHeaderCard, renderProjectCard } from '../lib/cards/projects.mjs';
import { renderLinkCard } from '../lib/cards/links.mjs';

test('stats and languages render valid 630px SVGs and handle zero/empty metrics', async () => {
  const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));
  const { light, dark } = resolvePalette(config.accent);
  const sample = getSampleData(config.username);

  const statsSample = await renderStatsCard({ data: sample, theme: dark });
  assert.deepEqual(validateSvgContent(statsSample).errors, []);
  assert.match(statsSample, /viewBox="0 0 630 /);
  assert.match(statsSample, /Sample data/);

  const statsZero = await renderStatsCard({
    data: {
      ...sample,
      isSample: false,
      stats: { commits: 0, prs: 0, issues: 0, stars: 0, repos: 1, followers: 0 },
    },
    theme: light,
  });
  assert.deepEqual(validateSvgContent(statsZero).errors, []);
  assert.doesNotMatch(statsZero, /Sample data/);

  const langSvg = await renderLanguagesCard({ data: sample, theme: light });
  assert.deepEqual(validateSvgContent(langSvg).errors, []);
  assert.match(langSvg, /viewBox="0 0 630 /);
  assert.match(langSvg, /Sample data/);
  assert.equal((langSvg.match(/data-cell="/g) || []).length, 100);

  const langEmpty = await renderLanguagesCard({
    data: { ...sample, isSample: false, languages: [] },
    theme: dark,
  });
  assert.deepEqual(validateSvgContent(langEmpty).errors, []);
  assert.equal((langEmpty.match(/data-cell="/g) || []).length, 100);
});

test('projects heading, 4 project cards, and 4 link cards render valid SVGs with XML escaping', async () => {
  const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));
  const { light, dark } = resolvePalette(config.accent);

  const projHdr = await renderProjectsHeaderCard({ theme: dark });
  assert.deepEqual(validateSvgContent(projHdr).errors, []);
  assert.match(projHdr, /viewBox="0 0 1280 /);

  for (const [idx, project] of config.projects.entries()) {
    const svg = await renderProjectCard({ project, index: idx, theme: idx % 2 === 0 ? dark : light });
    assert.deepEqual(validateSvgContent(svg).errors, []);
    assert.match(svg, /viewBox="0 0 630 /);
  }

  const muzhenSvg = await renderProjectCard({ project: config.projects[0], index: 0, theme: dark });
  assert.match(muzhenSvg, /PySide6 &amp; DirectML/);
  assert.doesNotMatch(muzhenSvg, /data-role="project-tag"/);

  // If tags are ever re-enabled, animated class must not sit on the same <g> as SVG transform="translate(...)"
  const taggedSvg = await renderProjectCard({
    project: { ...config.projects[0], tags: ['PySide6', 'DirectML'] },
    index: 0,
    theme: dark,
  });
  assert.doesNotMatch(taggedSvg, /<g[^>]*class="p-item"[^>]*transform="/);
  assert.match(taggedSvg, /data-role="project-tag"/);

  for (const [idx, link] of config.links.entries()) {
    const svg = await renderLinkCard({ link, index: idx, theme: idx % 2 === 0 ? light : dark });
    assert.deepEqual(validateSvgContent(svg).errors, []);
    assert.match(svg, /viewBox="0 0 305 /);
  }
});
