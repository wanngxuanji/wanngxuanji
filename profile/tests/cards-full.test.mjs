import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { resolvePalette } from '../lib/palette.mjs';
import { validateSvgContent } from '../lib/svg.mjs';
import { imageToMosaicGrid } from '../lib/mosaic.mjs';
import { getSampleData } from '../lib/sample-data.mjs';
import { renderHeaderCard } from '../lib/cards/header.mjs';
import { renderAboutCard } from '../lib/cards/about.mjs';
import { renderStackCard } from '../lib/cards/stack.mjs';
import { renderStreakCard } from '../lib/cards/streak.mjs';
import { renderFooterCard } from '../lib/cards/footer.mjs';

test('all 5 full-width cards render valid GitHub-compliant SVGs in light & dark', async () => {
  const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));
  const palettes = resolvePalette(config.accent);
  const mosaicGrid = await imageToMosaicGrid(path.resolve(config.photo), 40);
  const sample = getSampleData(config.username);

  const outputs = { light: [], dark: [] };
  for (const mode of ['light', 'dark']) {
    const theme = palettes[mode];
    const svgs = [
      await renderHeaderCard({ config, theme, mosaicGrid }),
      await renderAboutCard({ config, theme }),
      await renderStackCard({ config, theme }),
      await renderStreakCard({ data: sample, theme }),
      await renderFooterCard({ theme }),
    ];
    for (const svg of svgs) {
      assert.deepEqual(validateSvgContent(svg).errors, []);
      assert.match(svg, /viewBox="0 0 1280 /);
    }
    outputs[mode] = svgs;
  }

  assert.notEqual(outputs.light[0], outputs.dark[0]);
  assert.match(outputs.dark[0], /#D6EEFF/i);
  assert.match(outputs.light[0], /#0B2E59/i);
});

test('header omits location when empty and renders it when set; about escapes XML; streak badges Sample data accurately', async () => {
  const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));
  const { dark } = resolvePalette(config.accent);
  const mosaicGrid = await imageToMosaicGrid(path.resolve(config.photo), 40);

  const headerNoLoc = await renderHeaderCard({ config: { ...config, location: '' }, theme: dark, mosaicGrid });
  assert.doesNotMatch(headerNoLoc, /data-role="location"/);
  assert.match(headerNoLoc, /Im nothing\.\.\./);

  const headerWithLoc = await renderHeaderCard({ config: { ...config, location: 'Hanoi, VN' }, theme: dark, mosaicGrid });
  assert.match(headerWithLoc, /data-role="location"/);
  assert.match(headerWithLoc, /Hanoi, VN/);
  assert.doesNotMatch(headerWithLoc, /<g[^>]*class="meta"[^>]*transform="/);

  const aboutSvg = await renderAboutCard({ config, theme: dark });
  assert.match(aboutSvg, /MY FILMLIST/);
  assert.doesNotMatch(aboutSvg, /HEAD -&gt; main/);
  assert.match(aboutSvg, /战斗王之飓风战魂/);
  assert.match(aboutSvg, /虹猫蓝兔七侠传/);
  assert.match(aboutSvg, /カードファイト!! ヴァンガード/);
  assert.match(aboutSvg, /火力少年王/);
  assert.match(aboutSvg, /S1-S7/);
  assert.match(aboutSvg, /font-family:'Noto CJK'/);

  const sample = getSampleData(config.username);
  const streakSample = await renderStreakCard({ data: sample, theme: dark });
  assert.match(streakSample, /Sample data/);

  const streakReal = await renderStreakCard({ data: { ...sample, isSample: false }, theme: dark });
  assert.doesNotMatch(streakReal, /Sample data/);

  const footerSvg = await renderFooterCard({ theme: dark });
  assert.match(footerSvg, /git push origin main/);
  assert.match(footerSvg, /Everything up-to-date/);
});

test('header preserves diagonal sheen skew and streak/footer synchronize loop phases without wraparound', async () => {
  const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));
  const { dark } = resolvePalette(config.accent);
  const mosaicGrid = await imageToMosaicGrid(path.resolve(config.photo), 40);
  const sample = getSampleData(config.username);

  const headerSvg = await renderHeaderCard({ config, theme: dark, mosaicGrid });
  // Sheen rect must NOT rely on an SVG transform attribute that CSS keyframes override
  assert.doesNotMatch(headerSvg, /<rect[^>]*class="sheen"[^>]*transform="/);
  assert.match(headerSvg, /skewX\(-20/);

  // Streak must stack Longest Streak date on its own y-line below value and use synchronized keyframes (no delay wrap past loop)
  const streakSvg = await renderStreakCard({ data: sample, theme: dark });
  assert.doesNotMatch(streakSvg, /class="st-hit"[^>]*animation-delay:/);
  assert.match(streakSvg, /data-role="longest-date"/);
  const valMatch = /data-role="longest-value"[^>]*y="(\d+)"/.exec(streakSvg);
  const dateMatch = /data-role="longest-date"[^>]*y="(\d+)"/.exec(streakSvg);
  assert.ok(valMatch && dateMatch && Number(dateMatch[1]) > Number(valMatch[1]) + 10);

  // Footer bars and status text must use synchronized loop phases (no bar delay pushing clear past loop)
  const footerSvg = await renderFooterCard({ theme: dark });
  assert.doesNotMatch(footerSvg, /class="bar\b[^>]*animation-delay:/);
});
