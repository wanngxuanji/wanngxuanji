import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePalette } from '../lib/palette.mjs';

test('returns exact hand-tuned #7CC4FF light and dark themes', () => {
  const { light, dark } = resolvePalette('#7CC4FF');
  assert.equal(light.mode, 'light');
  assert.equal(dark.mode, 'dark');
  assert.equal(light.card, '#F2F8FE');
  assert.equal(dark.card, '#09111B');
  assert.equal(light.border, '#CFE3F6');
  assert.equal(dark.border, '#1A2E45');
  assert.equal(light.text, '#0B1E33');
  assert.equal(dark.text, '#ECF5FF');
  assert.deepEqual(light.squares, ['#E4EFFA', '#BCE0FF', '#7CC4FF', '#2F8EE5', '#1258A8']);
  assert.deepEqual(dark.squares, ['#111E2E', '#173B61', '#2568AD', '#4DA6F5', '#7CC4FF']);
  assert.equal(light.mosaic.length, 8);
  assert.equal(dark.mosaic.length, 8);
  assert.equal(light.langPalette.length, 7);
  assert.equal(dark.langPalette.length, 7);
});

test('derives valid hex ramps for arbitrary accent and supports overrides', () => {
  const { light, dark } = resolvePalette('#A855F7', { dark: { card: '#100818' } });
  const hexRe = /^#[0-9A-Fa-f]{6}$/;
  assert.equal(dark.card, '#100818');
  for (const theme of [light, dark]) {
    assert.match(theme.border, hexRe);
    assert.match(theme.text, hexRe);
    assert.match(theme.secondary, hexRe);
    assert.match(theme.accent, hexRe);
    assert.match(theme.streakHighlight, hexRe);
    assert.equal(theme.squares.length, 5);
    assert.equal(theme.mosaic.length, 8);
    assert.equal(theme.langPalette.length, 7);
    theme.squares.forEach((c) => assert.match(c, hexRe));
    theme.mosaic.forEach((c) => assert.match(c, hexRe));
    theme.langPalette.forEach((c) => assert.match(c, hexRe));
  }
});

test('falls back safely when accent hex is malformed or empty', () => {
  const { light, dark } = resolvePalette('not-a-color');
  assert.equal(light.card, '#F2F8FE');
  assert.equal(dark.card, '#09111B');
});

test('supports 3-digit shorthand hex and keeps neutral gray accents monochrome', () => {
  const shortHex = resolvePalette('#09f');
  const fullHex = resolvePalette('#0099FF');
  assert.deepEqual(shortHex, fullHex);

  const gray = resolvePalette('#808080');
  const isNeutral = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return Math.max(r, g, b) - Math.min(r, g, b) <= 2;
  };
  assert.ok(isNeutral(gray.dark.accent), `expected neutral dark.accent, got ${gray.dark.accent}`);
  assert.ok(isNeutral(gray.light.accent), `expected neutral light.accent, got ${gray.light.accent}`);
  gray.dark.squares.forEach((c) => assert.ok(isNeutral(c), `expected neutral square, got ${c}`));
});
