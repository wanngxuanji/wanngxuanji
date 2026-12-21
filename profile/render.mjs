import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePalette } from './lib/palette.mjs';
import { imageToMosaicGrid } from './lib/mosaic.mjs';
import { getSampleData } from './lib/sample-data.mjs';
import { generateReadme } from './lib/readme.mjs';
import { renderHeaderCard } from './lib/cards/header.mjs';
import { renderAboutCard } from './lib/cards/about.mjs';
import { renderStackCard } from './lib/cards/stack.mjs';
import { renderStatsCard } from './lib/cards/stats.mjs';
import { renderLanguagesCard } from './lib/cards/languages.mjs';
import { renderStreakCard } from './lib/cards/streak.mjs';
import { renderProjectsHeaderCard, renderProjectCard } from './lib/cards/projects.mjs';
import { renderLinkCard } from './lib/cards/links.mjs';
import { renderFooterCard } from './lib/cards/footer.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data/github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

async function loadGitHubData(username) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: Boolean(parsed.isSample) };
  } catch {
    return getSampleData(username);
  }
}

export async function renderAll() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadGitHubData(config.username);
  const palettes = resolvePalette(config.accent, config.palette);
  const photoPath = path.resolve(ROOT_DIR, config.photo || 'myLogo.png');
  const mosaicGrid = await imageToMosaicGrid(photoPath, 40);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const writtenFiles = [];
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  for (const mode of ['light', 'dark']) {
    const theme = palettes[mode];
    const jobs = [
      ['header', () => renderHeaderCard({ config, theme, mosaicGrid })],
      ['about', () => renderAboutCard({ config, theme })],
      ['stack', () => renderStackCard({ config, theme })],
      ['stats', () => renderStatsCard({ data, theme })],
      ['languages', () => renderLanguagesCard({ data, theme })],
      ['streak', () => renderStreakCard({ data, theme })],
      ['projects-header', () => renderProjectsHeaderCard({ theme })],
      ...projects.map((project, idx) => [
        `project-${idx + 1}`,
        () => renderProjectCard({ project, index: idx, theme }),
      ]),
      ...links.map((link, idx) => [
        `link-${idx + 1}`,
        () => renderLinkCard({ link, index: idx, theme }),
      ]),
      ['footer', () => renderFooterCard({ theme })],
    ];

    for (const [name, fn] of jobs) {
      const svg = await fn();
      const fileName = `${name}-${mode}.svg`;
      const outPath = path.join(CARDS_DIR, fileName);
      await fs.writeFile(outPath, `${svg}\n`, 'utf8');
      writtenFiles.push(fileName);
    }
  }

  const readme = generateReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');

  return {
    writtenFiles,
    isSample: data.isSample,
    readmePath: README_PATH,
  };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  renderAll()
    .then(({ writtenFiles, isSample }) => {
      const sourceLabel = isSample ? 'sample data ("Sample data" badge enabled)' : 'profile/data/github.json';
      console.log(`Rendered ${writtenFiles.length} SVG cards into profile/cards/ using ${sourceLabel}.`);
      console.log('Updated README.md.');
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
