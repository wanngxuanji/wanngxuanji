const DEFAULT_ACCENT = '#7CC4FF';

const DEFAULT_PALETTES = {
  light: {
    mode: 'light',
    card: '#F2F8FE',
    border: '#CFE3F6',
    text: '#0B1E33',
    secondary: '#546E8A',
    accent: '#1D78D1',
    squares: ['#E4EFFA', '#BCE0FF', '#7CC4FF', '#2F8EE5', '#1258A8'],
    streakHighlight: '#0A4080',
    mosaic: [
      '#E4EFFA',
      '#D5ECFF',
      '#AEDBFF',
      '#7CC4FF',
      '#4BA0F0',
      '#2476C9',
      '#135094',
      '#0B2E59',
    ],
    langPalette: [
      '#1D78D1',
      '#0D9488',
      '#6366F1',
      '#D97706',
      '#DB2777',
      '#475569',
      '#94A3B8',
    ],
  },
  dark: {
    mode: 'dark',
    card: '#09111B',
    border: '#1A2E45',
    text: '#ECF5FF',
    secondary: '#84A1BF',
    accent: '#7CC4FF',
    squares: ['#111E2E', '#173B61', '#2568AD', '#4DA6F5', '#7CC4FF'],
    streakHighlight: '#BDE2FF',
    mosaic: [
      '#111E2E',
      '#152E4A',
      '#1C4875',
      '#286BAE',
      '#4295E3',
      '#6BB8FC',
      '#9AD2FF',
      '#D6EEFF',
    ],
    langPalette: [
      '#7CC4FF',
      '#34D399',
      '#A5B4FC',
      '#FBBF24',
      '#F472B6',
      '#94A3B8',
      '#475569',
    ],
  },
};

function normalizeHex(hex) {
  if (typeof hex !== 'string') return null;
  const trimmed = hex.trim();
  const shortMatch = /^#?([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toUpperCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const match = /^#?([0-9a-fA-F]{6})$/.exec(trimmed);
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toByte = (v) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function deriveFromHex(hex) {
  const { h, s } = hexToHsl(hex);
  const sat = s < 12 ? 0 : Math.max(45, Math.min(92, s));

  const light = {
    mode: 'light',
    card: hslToHex(h, Math.min(55, sat * 0.65), 97),
    border: hslToHex(h, Math.min(50, sat * 0.6), 88),
    text: hslToHex(h, Math.min(55, sat * 0.65), 12),
    secondary: hslToHex(h, Math.min(28, sat * 0.35), 43),
    accent: hslToHex(h, sat, 45),
    squares: [
      hslToHex(h, Math.min(45, sat * 0.5), 93),
      hslToHex(h, Math.min(82, sat), 83),
      hslToHex(h, Math.min(90, sat), 68),
      hslToHex(h, sat, 52),
      hslToHex(h, Math.min(85, sat), 36),
    ],
    streakHighlight: hslToHex(h, Math.min(88, sat), 26),
    mosaic: [
      hslToHex(h, Math.min(45, sat * 0.5), 93),
      hslToHex(h, Math.min(85, sat), 88),
      hslToHex(h, Math.min(88, sat), 78),
      hslToHex(h, Math.min(90, sat), 66),
      hslToHex(h, sat, 54),
      hslToHex(h, sat, 43),
      hslToHex(h, Math.min(85, sat), 31),
      hslToHex(h, Math.min(82, sat), 20),
    ],
    langPalette: [
      hslToHex(h, sat, 45),
      hslToHex(h + 45, 72, 38),
      hslToHex(h - 45, 70, 52),
      hslToHex(h + 155, 76, 44),
      hslToHex(h - 145, 70, 48),
      hslToHex(h, 18, 40),
      hslToHex(h, 14, 62),
    ],
  };

  const dark = {
    mode: 'dark',
    card: hslToHex(h, Math.min(48, sat * 0.52), 7),
    border: hslToHex(h, Math.min(44, sat * 0.48), 18),
    text: hslToHex(h, Math.min(60, sat * 0.65), 96),
    secondary: hslToHex(h, Math.min(30, sat * 0.35), 64),
    accent: hslToHex(h, Math.min(95, sat), 72),
    squares: [
      hslToHex(h, Math.min(44, sat * 0.48), 13),
      hslToHex(h, Math.min(60, sat * 0.68), 23),
      hslToHex(h, Math.min(72, sat * 0.8), 38),
      hslToHex(h, Math.min(85, sat * 0.92), 58),
      hslToHex(h, Math.min(95, sat), 74),
    ],
    streakHighlight: hslToHex(h, Math.min(95, sat), 86),
    mosaic: [
      hslToHex(h, Math.min(44, sat * 0.48), 13),
      hslToHex(h, Math.min(54, sat * 0.62), 19),
      hslToHex(h, Math.min(64, sat * 0.72), 28),
      hslToHex(h, Math.min(72, sat * 0.8), 40),
      hslToHex(h, Math.min(82, sat * 0.88), 54),
      hslToHex(h, Math.min(90, sat * 0.95), 68),
      hslToHex(h, Math.min(95, sat), 80),
      hslToHex(h, Math.min(95, sat), 91),
    ],
    langPalette: [
      hslToHex(h, Math.min(95, sat), 74),
      hslToHex(h + 45, 72, 62),
      hslToHex(h - 45, 76, 76),
      hslToHex(h + 155, 84, 62),
      hslToHex(h - 145, 80, 68),
      hslToHex(h, 20, 62),
      hslToHex(h, 16, 40),
    ],
  };

  return { light, dark };
}

function cloneTheme(theme) {
  return {
    ...theme,
    squares: [...theme.squares],
    mosaic: [...theme.mosaic],
    langPalette: [...theme.langPalette],
  };
}

export function resolvePalette(accentHex = DEFAULT_ACCENT, overrides = undefined) {
  const normalized = normalizeHex(accentHex) ?? DEFAULT_ACCENT;
  const base =
    normalized === DEFAULT_ACCENT
      ? { light: cloneTheme(DEFAULT_PALETTES.light), dark: cloneTheme(DEFAULT_PALETTES.dark) }
      : deriveFromHex(normalized);

  if (overrides?.light && typeof overrides.light === 'object') {
    Object.assign(base.light, overrides.light);
  }
  if (overrides?.dark && typeof overrides.dark === 'object') {
    Object.assign(base.dark, overrides.dark);
  }
  return base;
}
