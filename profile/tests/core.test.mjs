import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import sharp from 'sharp';
import { escapeXml, wrapText, shortHash, buildCardSvg, validateSvgContent } from '../lib/svg.mjs';
import { embedCardFonts } from '../lib/font.mjs';
import { getIcon } from '../lib/icons.mjs';
import { buildPixelTextMatrix } from '../lib/pixel-font.mjs';
import { imageToMosaicGrid } from '../lib/mosaic.mjs';
import { resolvePalette } from '../lib/palette.mjs';

test('escapeXml, wrapText, shortHash, and validateSvgContent enforce GitHub SVG rules', () => {
  assert.equal(escapeXml('A & B <C> "D" \'E\''), 'A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;');
  assert.equal(shortHash('hello').length, 7);
  assert.equal(shortHash('hello'), shortHash('hello'));
  assert.notEqual(shortHash('hello'), shortHash('world'));
  const lines = wrapText('Frame-accurate CJK hardsub extractor for Windows using PySide6 & DirectML.', 36, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines.every((l) => l.length <= 36));

  const { dark } = resolvePalette('#7CC4FF');
  const svg = buildCardSvg({
    width: 630,
    height: 200,
    theme: dark,
    fontCss: "@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,AAAA) format('woff2');}",
    styles: '.a{opacity:1;}',
    body: '<text x="20" y="40">OK</text>',
    title: 'Test Card',
  });
  assert.deepEqual(validateSvgContent(svg).errors, []);
  assert.equal(validateSvgContent('<svg><script>alert(1)</script></svg>').valid, false);
  assert.equal(validateSvgContent('<svg><image href="https://example.com/a.png"/></svg>').valid, false);
  assert.equal(validateSvgContent('<svg><g><rect x="0" y="0"/></svg>').valid, false);
  assert.equal(validateSvgContent(svg.replace('Test Card', 'A & B')).valid, false);
  assert.equal(validateSvgContent(svg.replace('aria-label="Test Card"', 'aria-label="a < b"')).valid, false);
  assert.equal(validateSvgContent(svg.replace('<style>', '<style>@import "https://evil.example/f.css";')).valid, false);
});

test('embedCardFonts produces compact Plus Jakarta Sans, IBM Plex Mono, and CJK base64 woff2 CSS', async () => {
  const css = await embedCardFonts({
    text: 'WANNG Im nothing... 战斗王之飓风战魂 カードファイト!! 100%',
    weights: [400, 500, 700],
    monoText: 'S1-S3 git push',
  });
  assert.match(css, /font-family:'Plus Jakarta Sans'/);
  assert.match(css, /font-family:'IBM Plex Mono'/);
  assert.match(css, /font-family:'Noto CJK'/);
  assert.match(css, /data:font\/woff2;base64,/);
  const emptyCss = await embedCardFonts({ text: '', weights: [400] });
  assert.match(emptyCss, /data:font\/woff2;base64,/);
});

test('getIcon resolves simple-icons entries and returns minimalist line-icon fallback', () => {
  const py = getIcon('Python');
  assert.ok(py.path && py.path.length > 10);
  const email = getIcon('Email');
  assert.ok(email.path || (email.paths && email.paths.length > 0));
  const unknown = getIcon('NonExistentCustomToolXYZ');
  assert.equal(unknown.stroke, true);
  assert.ok(unknown.paths && unknown.paths.length > 0);
  const csharp = getIcon('C#');
  assert.equal(csharp.stroke, true);
  assert.ok(csharp.paths && csharp.paths.length > 0);
});

test('buildPixelTextMatrix centers WANNG in 35x11 grid', () => {
  const { mask, colOrder } = buildPixelTextMatrix('WANNG', 35, 11);
  assert.equal(mask.length, 11);
  assert.equal(mask[0].length, 35);
  assert.equal(colOrder.length, 11);
  const litCount = mask.flat().filter(Boolean).length;
  assert.ok(litCount > 50 && litCount < 140);
});

test('imageToMosaicGrid converts myLogo.png into 40x40 0..7 grid with empty background', async () => {
  const grid = await imageToMosaicGrid(path.resolve('myLogo.png'), 40);
  assert.equal(grid.length, 40);
  assert.equal(grid[0].length, 40);
  assert.equal(grid[0][0], 0);
  const vals = new Set(grid.flat());
  assert.ok(vals.has(0));
  assert.equal(Math.max(...vals), 7);
});

test('imageToMosaicGrid also handles opaque plain-background images cleanly', async () => {
  const width = 40;
  const height = 40;
  const raw = Buffer.alloc(width * height * 3, 250);
  for (let y = 10; y < 30; y++) {
    for (let x = 10; x < 30; x++) {
      const idx = (y * width + x) * 3;
      raw[idx] = 20;
      raw[idx + 1] = 20;
      raw[idx + 2] = 20;
    }
  }
  const pngBuf = await sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
  const grid = await imageToMosaicGrid(pngBuf, 40);
  assert.equal(grid[0][0], 0);
  assert.ok(grid[20][20] >= 5);
});
