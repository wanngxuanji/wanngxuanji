import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSvgContent } from './lib/svg.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

async function main() {
  const entries = (await fs.readdir(CARDS_DIR)).filter((f) => f.endsWith('.svg')).sort();
  if (entries.length === 0) {
    throw new Error('No SVG files found in profile/cards/. Run `node profile/render.mjs` first.');
  }

  let totalBytes = 0;
  const failures = [];

  for (const file of entries) {
    const fullPath = path.join(CARDS_DIR, file);
    const content = await fs.readFile(fullPath, 'utf8');
    totalBytes += Buffer.byteLength(content, 'utf8');
    const result = validateSvgContent(content);
    if (!result.valid) {
      failures.push(`${file}: ${result.errors.join('; ')}`);
    }
  }

  // Verify every card asset referenced in README.md exists on disk
  const readme = await fs.readFile(README_PATH, 'utf8');
  const refs = new Set();
  const refRegex = /(?:src|srcset)="\.\/(profile\/cards\/[^"]+\.svg)"/g;
  let match;
  while ((match = refRegex.exec(readme)) !== null) {
    refs.add(match[1]);
  }
  if (refs.size === 0) {
    failures.push('README.md contains no profile/cards/*.svg references');
  }
  for (const relPath of refs) {
    try {
      await fs.access(path.join(ROOT_DIR, relPath));
    } catch {
      failures.push(`README.md references missing file: ${relPath}`);
    }
  }

  if (failures.length > 0) {
    console.error('SVG validation failed:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  const avgKb = (totalBytes / entries.length / 1024).toFixed(1);
  const totalKb = (totalBytes / 1024).toFixed(1);
  console.log(
    `PASS: ${entries.length}/${entries.length} SVGs valid (total ${totalKb} KB, avg ${avgKb} KB/card); ${refs.size}/${refs.size} README asset links verified.`
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
