import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CARDS_DIR = path.join(__dirname, 'cards');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const PORT = Number(process.env.PORT || 4173);
const HOST = '127.0.0.1';

function buildColumnHtml(mode, config, stamp) {
  const isDark = mode === 'dark';
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);
  const img = (name, alt, cls = 'w-100') =>
    `<img class="${cls}" src="/profile/cards/${name}-${mode}.svg?t=${stamp}" alt="${alt.replace(/"/g, '&quot;')}" />`;
  const linked = (url, name, alt, cls) =>
    `<a class="card-link ${cls}" href="${url.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer"><img src="/profile/cards/${name}-${mode}.svg?t=${stamp}" alt="${alt.replace(/"/g, '&quot;')}" /></a>`;

  return `
  <section class="gh-column ${isDark ? 'gh-dark' : 'gh-light'}">
    <div class="gh-bar">
      <span class="gh-dot"></span>
      <span>${config.username || 'wanngxuanji'} / README.md — <strong>${isDark ? 'Dark' : 'Light'}</strong> (896px GitHub width)</span>
    </div>
    <article class="gh-readme">
      <div class="row">${img('header', 'Header')}</div>
      <div class="row">${img('about', 'My Filmlist')}</div>
      <div class="row">${img('stack', 'Stack')}</div>
      <div class="row pair">${img('stats', 'Stats', 'w-49')}${img('languages', 'Languages', 'w-49')}</div>
      <div class="row">${img('streak', 'Streak')}</div>
      <div class="row">${img('projects-header', 'Projects')}</div>
      <div class="row pair">
        ${projects.slice(0, 2).map((p, i) => linked(p.url, `project-${i + 1}`, p.name, 'w-49')).join('')}
      </div>
      <div class="row pair">
        ${projects.slice(2, 4).map((p, i) => linked(p.url, `project-${i + 3}`, p.name, 'w-49')).join('')}
      </div>
      <div class="row quad">
        ${links.map((l, i) => linked(l.url, `link-${i + 1}`, l.name, 'w-23')).join('')}
      </div>
      <div class="row">${img('footer', 'Footer')}</div>
    </article>
  </section>`;
}

function buildHtml(config) {
  const stamp = Date.now();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.shortName || 'Profile'} — GitHub README Preview (Light &amp; Dark)</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      background: #060a10;
      color: #dbe8f6;
    }
    header.toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 24px;
      background: rgba(9, 17, 27, 0.92);
      border-bottom: 1px solid #1a2e45;
      backdrop-filter: blur(8px);
    }
    .toolbar h1 {
      margin: 0;
      font-size: 14px;
      color: #7cc4ff;
      letter-spacing: 0.6px;
    }
    .controls {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    button {
      background: #111e2e;
      color: #ecf5ff;
      border: 1px solid #1a2e45;
      border-radius: 6px;
      padding: 6px 12px;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    button.active {
      background: #173b61;
      border-color: #7cc4ff;
      color: #ffffff;
    }
    main {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
      padding: 24px;
    }
    body.mode-split main {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(640px, 1fr));
      align-items: start;
      max-width: 1860px;
      margin: 0 auto;
    }
    body.mode-light .gh-dark { display: none; }
    body.mode-dark .gh-light { display: none; }
    .gh-column {
      width: 100%;
      max-width: 896px;
      margin: 0 auto;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #30363d;
    }
    .gh-dark {
      background: #0d1117;
      color: #c9d1d9;
      border-color: #30363d;
    }
    .gh-light {
      background: #ffffff;
      color: #1f2328;
      border-color: #d0d7de;
    }
    .gh-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      font-size: 12px;
      border-bottom: 1px solid currentColor;
      border-bottom-color: rgba(128, 128, 128, 0.25);
    }
    .gh-dot {
      width: 10px;
      height: 10px;
      border-radius: 3px;
      background: #7cc4ff;
      display: inline-block;
    }
    .gh-readme {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .row {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: stretch;
      gap: 1.5%;
    }
    .row img {
      display: block;
      height: auto;
    }
    .w-100 { width: 100%; }
    .w-49 { width: 49.2%; }
    .w-23 { width: 23.8%; }
    .card-link {
      display: block;
      text-decoration: none;
    }
    .card-link img { width: 100%; }
  </style>
</head>
<body class="mode-both">
  <header class="toolbar">
    <h1>WANNG // GitHub Profile SVG Preview (896px)</h1>
    <div class="controls">
      <button id="btn-both" class="active" onclick="setMode('both')">Dark + Light (Stacked 896px)</button>
      <button id="btn-split" onclick="setMode('split')">Side by Side</button>
      <button id="btn-dark" onclick="setMode('dark')">Dark Only</button>
      <button id="btn-light" onclick="setMode('light')">Light Only</button>
      <button onclick="location.reload()">Reload Cards</button>
    </div>
  </header>
  <main>
    ${buildColumnHtml('dark', config, stamp)}
    ${buildColumnHtml('light', config, stamp)}
  </main>
  <script>
    function setMode(m) {
      document.body.className = 'mode-' + m;
      for (const id of ['both', 'split', 'dark', 'light']) {
        document.getElementById('btn-' + id).classList.toggle('active', id === m);
      }
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = new URL(req.url || '/', `http://${HOST}:${PORT}`).pathname;
    if (urlPath === '/' || urlPath === '/index.html') {
      const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
      const html = buildHtml(config);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
      const safeName = path.basename(urlPath);
      const filePath = path.join(CARDS_DIR, safeName);
      const svg = await fs.readFile(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(svg);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(err.message || 'Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`GitHub README SVG preview running at http://${HOST}:${PORT}`);
});
