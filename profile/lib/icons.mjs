import * as simpleIcons from 'simple-icons';

const SLUG_ALIASES = {
  'node.js': 'nodedotjs',
  nodejs: 'nodedotjs',
  'next.js': 'nextdotjs',
  nextjs: 'nextdotjs',
  'vue.js': 'vuedotjs',
  css: 'css',
  css3: 'css',
  html: 'html5',
  html5: 'html5',
  bash: 'gnubash',
  shell: 'gnubash',
  'github actions': 'githubactions',
  'google chrome': 'googlechrome',
  chrome: 'googlechrome',
  'c++': 'cplusplus',
  typescript: 'typescript',
  javascript: 'javascript',
  python: 'python',
  qt: 'qt',
  pyside6: 'qt',
  onnx: 'onnx',
  ffmpeg: 'ffmpeg',
  git: 'git',
  linux: 'linux',
  android: 'android',
  sqlite: 'sqlite',
  github: 'github',
  discord: 'discord',
  instagram: 'instagram',
  x: 'x',
  twitter: 'x',
  docker: 'docker',
  rust: 'rust',
  go: 'go',
  react: 'react',
  tailwind: 'tailwindcss',
  'tailwind css': 'tailwindcss',
};

const LINE_ICON_FALLBACKS = {
  powershell: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
      'M7 9l4 3-4 3',
      'M13 15h4',
    ],
  },
  email: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M3 6h18a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 21 18H3a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 3 6Z',
      'M2.5 7.5 12 13.5l9.5-6',
    ],
  },
  mail: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M3 6h18a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 21 18H3a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 3 6Z',
      'M2.5 7.5 12 13.5l9.5-6',
    ],
  },
  linkedin: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
      'M8 11v6',
      'M8 7.5v.5',
      'M12 17v-6',
      'M12 13a2.5 2.5 0 0 1 5 0v4',
    ],
  },
  vscode: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: ['M8 8 4 12l4 4', 'M16 8l4 4-4 4', 'M13.5 5 10.5 19'],
  },
  'vs code': {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: ['M8 8 4 12l4 4', 'M16 8l4 4-4 4', 'M13.5 5 10.5 19'],
  },
  'c#': {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M11 7.5a5.2 5.2 0 1 0 0 9',
      'M14.5 9v6',
      'M18.5 9v6',
      'M13 10.7h7',
      'M13 13.3h7',
    ],
  },
  website: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Z',
      'M2.5 12h19',
      'M12 2.5c2.8 2.8 4.2 6 4.2 9.5s-1.4 6.7-4.2 9.5c-2.8-2.8-4.2-6-4.2-9.5s1.4-6.7 4.2-9.5Z',
    ],
  },
};

const GENERIC_LINE_ICON = {
  viewBox: '0 0 24 24',
  stroke: true,
  paths: [
    'M4 4h16v16H4Z',
    'M9 9l-2.5 3L9 15',
    'M15 9l2.5 3L15 15',
    'M13 8.5 11 15.5',
  ],
};

function lookupSimpleIcon(slug) {
  if (!slug) return null;
  const cleaned = slug.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleaned) return null;
  const exportName = `si${cleaned[0].toUpperCase()}${cleaned.slice(1)}`;
  const entry = simpleIcons[exportName];
  if (entry?.path) {
    return { viewBox: '0 0 24 24', path: entry.path, stroke: false };
  }
  return null;
}

export function getIcon(name) {
  const key = String(name ?? '').trim().toLowerCase();
  if (LINE_ICON_FALLBACKS[key]) {
    return LINE_ICON_FALLBACKS[key];
  }
  const aliasSlug = SLUG_ALIASES[key] ?? key;
  const simple = lookupSimpleIcon(aliasSlug);
  if (simple) return simple;
  if (LINE_ICON_FALLBACKS[aliasSlug]) {
    return LINE_ICON_FALLBACKS[aliasSlug];
  }
  return GENERIC_LINE_ICON;
}
