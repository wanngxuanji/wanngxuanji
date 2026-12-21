import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { generateReadme } from '../lib/readme.mjs';

test('generateReadme uses <picture>, prefers-color-scheme, required widths, links, and alt text', async () => {
  const config = JSON.parse(await fs.readFile('profile/config.json', 'utf8'));
  const md = generateReadme(config);
  assert.match(md, /prefers-color-scheme: dark/);
  assert.match(md, /width="100%"/);
  assert.match(md, /width="49%"/);
  assert.match(md, /width="23%"/);
  for (const p of config.projects) assert.ok(md.includes(p.url), `missing project url ${p.url}`);
  for (const l of config.links) assert.ok(md.includes(l.url), `missing link url ${l.url}`);
  const imgs = md.match(/<img\b[^>]*>/g) || [];
  assert.equal(imgs.length, 16);
  for (const img of imgs) {
    assert.match(img, /\balt="[^"]+"/);
  }
});
