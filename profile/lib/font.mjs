import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');

const SANS_PATHS = {
  400: path.join(ROOT_DIR, 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2'),
  500: path.join(ROOT_DIR, 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2'),
  700: path.join(ROOT_DIR, 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2'),
};

const MONO_PATHS = {
  400: path.join(ROOT_DIR, 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2'),
  500: path.join(ROOT_DIR, 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2'),
  700: path.join(ROOT_DIR, 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff2'),
};

const CJK_PKGS = {
  sc: path.join(ROOT_DIR, 'node_modules/@fontsource/noto-sans-sc'),
  jp: path.join(ROOT_DIR, 'node_modules/@fontsource/noto-sans-jp'),
};

const rawFileCache = new Map();
const subsetCache = new Map();
const cjkIndexCache = new Map();

async function readCachedFile(filePath) {
  if (!rawFileCache.has(filePath)) {
    rawFileCache.set(filePath, await fs.readFile(filePath));
  }
  return rawFileCache.get(filePath);
}

function uniqueSortedChars(text, fallback = 'A') {
  const chars = new Set([' ']);
  for (const ch of String(text ?? '')) {
    if (ch.codePointAt(0) < 0x2000 || ch === '–' || ch === '—' || ch === '…') {
      chars.add(ch);
    }
  }
  if (chars.size === 1) chars.add(fallback);
  return [...chars].sort().join('');
}

function isKana(cp) {
  return (cp >= 0x3040 && cp <= 0x30ff) || (cp >= 0x31f0 && cp <= 0x31ff) || cp === 0x30fc;
}

function isCjk(cp) {
  return (
    isKana(cp) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x3000 && cp <= 0x303f) ||
    (cp >= 0xff00 && cp <= 0xffef)
  );
}

function parseUnicodeRange(rangeStr) {
  const ranges = [];
  for (const part of rangeStr.split(',')) {
    const clean = part.trim().replace(/^U\+/i, '');
    if (!clean) continue;
    if (clean.includes('-')) {
      const [a, b] = clean.split('-');
      ranges.push([parseInt(a, 16), parseInt(b, 16)]);
    } else {
      const v = parseInt(clean, 16);
      ranges.push([v, v]);
    }
  }
  return ranges;
}

async function getCjkIndex(script) {
  if (cjkIndexCache.has(script)) return cjkIndexCache.get(script);
  const pkgDir = CJK_PKGS[script];
  const css = await fs.readFile(path.join(pkgDir, '500.css'), 'utf8');
  const entries = [];
  const blockRe = /@font-face\s*\{([\s\S]*?)\}/g;
  let m;
  while ((m = blockRe.exec(css)) !== null) {
    const body = m[1];
    const urlMatch = /url\(\.\/(files\/[^)]+\.woff2)\)/.exec(body);
    const rangeMatch = /unicode-range:\s*([^;]+);/.exec(body);
    if (!urlMatch || !rangeMatch) continue;
    entries.push({
      filePath: path.join(pkgDir, urlMatch[1]),
      ranges: parseUnicodeRange(rangeMatch[1]),
    });
  }
  cjkIndexCache.set(script, entries);
  return entries;
}

function findSliceForCodePoint(entries, cp) {
  for (const entry of entries) {
    for (const [start, end] of entry.ranges) {
      if (cp >= start && cp <= end) return entry.filePath;
    }
  }
  return null;
}

async function buildCjkRules(text) {
  const cjkChars = [];
  const seen = new Set();
  for (const ch of String(text ?? '')) {
    const cp = ch.codePointAt(0);
    if (!seen.has(ch) && isCjk(cp)) {
      seen.add(ch);
      cjkChars.push({ ch, cp });
    }
  }
  if (cjkChars.length === 0) return [];

  const scIndex = await getCjkIndex('sc');
  const jpIndex = await getCjkIndex('jp');
  const bySlice = new Map();

  for (const { ch, cp } of cjkChars) {
    const primary = isKana(cp) ? jpIndex : scIndex;
    const secondary = isKana(cp) ? scIndex : jpIndex;
    const slicePath = findSliceForCodePoint(primary, cp) ?? findSliceForCodePoint(secondary, cp);
    if (!slicePath) continue;
    if (!bySlice.has(slicePath)) bySlice.set(slicePath, []);
    bySlice.get(slicePath).push({ ch, cp });
  }

  const rules = [];
  for (const [slicePath, items] of bySlice.entries()) {
    const chars = items.map((x) => x.ch).sort().join('');
    const key = `cjk:${slicePath}:${chars}`;
    let base64 = subsetCache.get(key);
    if (!base64) {
      const buf = await readCachedFile(slicePath);
      const subsetBuf = await subsetFont(buf, chars, { targetFormat: 'woff2' });
      base64 = Buffer.from(subsetBuf).toString('base64');
      subsetCache.set(key, base64);
    }
    const uRange = items
      .map((x) => `U+${x.cp.toString(16).toUpperCase()}`)
      .join(',');
    rules.push(
      `@font-face{font-family:'Noto CJK';font-style:normal;font-weight:500;src:url(data:font/woff2;base64,${base64}) format('woff2');unicode-range:${uRange};}`
    );
  }
  return rules;
}

async function subsetFamily(familyName, pathsMap, text, weights) {
  const charset = uniqueSortedChars(text);
  const rules = [];
  for (const weight of weights) {
    const filePath = pathsMap[weight] ?? pathsMap[400];
    const key = `${familyName}:${weight}:${charset}`;
    let base64 = subsetCache.get(key);
    if (!base64) {
      const sourceBuf = await readCachedFile(filePath);
      const subsetBuf = await subsetFont(sourceBuf, charset, { targetFormat: 'woff2' });
      base64 = Buffer.from(subsetBuf).toString('base64');
      subsetCache.set(key, base64);
    }
    rules.push(
      `@font-face{font-family:'${familyName}';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${base64}) format('woff2');}`
    );
  }
  return rules;
}

export async function embedCardFonts({
  text = '',
  weights = [400, 500, 700],
  monoText = '',
  monoWeights = [400, 500],
} = {}) {
  const rules = await subsetFamily('Plus Jakarta Sans', SANS_PATHS, text, weights);
  if (monoText && String(monoText).trim().length > 0) {
    const monoRules = await subsetFamily('IBM Plex Mono', MONO_PATHS, monoText, monoWeights);
    rules.push(...monoRules);
  }
  const cjkRules = await buildCjkRules(text);
  rules.push(...cjkRules);
  return rules.join('\n');
}
