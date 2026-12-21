import { buildCardSvg, escapeXml } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';
import { buildPixelTextMatrix } from '../pixel-font.mjs';

function seededLevel(r, c) {
  const n = Math.abs(Math.sin((r + 1) * 12.9898 + (c + 1) * 78.233) * 43758.5453) % 1;
  if (n < 0.64) return 0;
  if (n < 0.89) return 1;
  return 2;
}

function buildRoundedRectPath(x, y, size, r) {
  return `M${(x + r).toFixed(1)},${y.toFixed(1)}h${(size - 2 * r).toFixed(1)}a${r},${r} 0 0 1 ${r},${r}v${(size - 2 * r).toFixed(1)}a${r},${r} 0 0 1 -${r},${r}h-${(size - 2 * r).toFixed(1)}a${r},${r} 0 0 1 -${r},-${r}v-${(size - 2 * r).toFixed(1)}a${r},${r} 0 0 1 ${r},-${r}Z`;
}

export async function renderHeaderCard({ config, theme, mosaicGrid }) {
  const width = 1280;
  const height = 420;
  const shortName = String(config.shortName || 'WANNG').trim().slice(0, 8);
  const role = String(config.role || '').trim();
  const location = String(config.location || '').trim();
  const handle = `@${config.username || 'wanngxuanji'}`;

  const usedText = `${handle}${role}${location}${shortName}`;
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700] });

  // 1. Left 40x40 rounded-square logo mosaic
  const gridSize = mosaicGrid.length;
  const frameX = 36;
  const frameY = 36;
  const frameSize = 348;
  const step = 8.2;
  const sq = 6.6;
  const radius = 1.5;
  const ox = frameX + (frameSize - (gridSize * step - (step - sq))) / 2;
  const oy = frameY + (frameSize - (gridSize * step - (step - sq))) / 2;

  const emptyPathParts = [];
  const mosaicSquares = [];
  const mBuckets = 16;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const level = mosaicGrid[r][c] ?? 0;
      const x = ox + c * step;
      const y = oy + r * step;
      if (level === 0) {
        emptyPathParts.push(buildRoundedRectPath(x, y, sq, radius));
      } else {
        const diag = (r + c) / (2 * (gridSize - 1));
        const bucket = Math.min(mBuckets - 1, Math.floor(diag * mBuckets));
        mosaicSquares.push(
          `<rect class="mq m${level} mb${bucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="${radius}"/>`
        );
      }
    }
  }

  // 2. Right 35x11 contribution grid aligned cleanly to x=1244 right edge + 5x7 pixel name
  const pCols = 35;
  const pRows = 11;
  const pStep = 23.6;
  const pSq = 18.4;
  const pRx = 3.8;
  const pOx = 422;
  const pOy = 70;
  const { mask, colOrder, textCols } = buildPixelTextMatrix(shortName, pCols, pRows);

  const bgSquares = [];
  const litSquares = [];
  const clipRects = [];
  const bgBuckets = 10;
  const litBuckets = 16;
  const maxOrder = Math.max(1, textCols - 1);

  for (let r = 0; r < pRows; r++) {
    for (let c = 0; c < pCols; c++) {
      const x = pOx + c * pStep;
      const y = pOy + r * pStep;
      const bgLvl = seededLevel(r, c);
      const bgBucket = Math.min(bgBuckets - 1, Math.floor((c / pCols) * bgBuckets));
      bgSquares.push(
        `<rect class="bgq b${bgLvl} gb${bgBucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pSq}" height="${pSq}" rx="${pRx}"/>`
      );
      if (mask[r][c]) {
        const order = Math.max(0, colOrder[r][c]);
        const lBucket = Math.min(litBuckets - 1, Math.floor((order / maxOrder) * litBuckets));
        litSquares.push(
          `<rect class="lq lb${lBucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pSq}" height="${pSq}" rx="${pRx}"/>`
        );
        clipRects.push(
          `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${pSq}" height="${pSq}" rx="${pRx}"/>`
        );
      }
    }
  }

  // Synchronized per-bucket keyframes: build 0-22%, hold 22-87% (65% simultaneous readable hold), clear 87-93%
  const bucketCss = [];
  for (let i = 0; i < mBuckets; i++) {
    const s = (1 + (i / (mBuckets - 1)) * 10).toFixed(1);
    const e = (Number(s) + 4.5).toFixed(1);
    bucketCss.push(
      `.mb${i}{animation:mbk${i} 13s cubic-bezier(0.22,1,0.36,1) infinite;}@keyframes mbk${i}{0%,${s}%{opacity:0;transform:scale(0.35);}${e}%,87%{opacity:1;transform:scale(1);}93%,100%{opacity:0;transform:scale(0.45);}}`
    );
  }
  for (let i = 0; i < bgBuckets; i++) {
    const s = (0.5 + (i / (bgBuckets - 1)) * 5.5).toFixed(1);
    const e = (Number(s) + 4).toFixed(1);
    bucketCss.push(
      `.gb${i}{animation:gbk${i} 13s ease-out infinite;}@keyframes gbk${i}{0%,${s}%{opacity:0;transform:scale(0.6);}${e}%,87%{opacity:1;transform:scale(1);}93%,100%{opacity:0;transform:scale(0.7);}}`
    );
  }
  for (let i = 0; i < litBuckets; i++) {
    const s = (8.5 + (i / (litBuckets - 1)) * 11).toFixed(1);
    const p = (Number(s) + 3.2).toFixed(1);
    const e = (Number(s) + 5.2).toFixed(1);
    bucketCss.push(
      `.lb${i}{animation:lbk${i} 13s cubic-bezier(0.22,1,0.36,1) infinite;}@keyframes lbk${i}{0%,${s}%{opacity:0;transform:scale(0.4);}${p}%{opacity:1;transform:scale(1.06);}${e}%,87%{opacity:1;transform:scale(1);}93%,100%{opacity:0;transform:scale(0.45);}}`
    );
  }

  const shadeCss = [];
  for (let lvl = 1; lvl <= 7; lvl++) {
    shadeCss.push(`.m${lvl}{fill:${theme.mosaic[lvl]};}`);
  }

  const litFill = theme.squares[4];
  const sheenColor = theme.mode === 'dark' ? '#FFFFFF' : '#E6F4FF';

  const styles = [
    `.frame{fill:${theme.mode === 'dark' ? '#070D16' : '#EBF4FD'};stroke:${theme.border};stroke-width:1.2;}`,
    `.m0-path{fill:${theme.mosaic[0]};opacity:${theme.mode === 'dark' ? '0.55' : '0.8'};}`,
    ...shadeCss,
    `.b0{fill:${theme.squares[0]};}`,
    `.b1{fill:${theme.squares[1]};}`,
    `.b2{fill:${theme.squares[2]};fill-opacity:0.58;}`,
    `.mq,.bgq,.lq{opacity:1;transform-box:fill-box;transform-origin:center;}`,
    `.lq{fill:${litFill};}`,
    `.sheen{opacity:0;animation:sheenSweep 13s ease-in-out infinite;}`,
    `.meta{opacity:1;animation:metaFade 13s ease-out infinite;}`,
    ...bucketCss,
    `@keyframes sheenSweep{0%,26%{opacity:0;transform:translateX(-260px);}30%{opacity:0.55;transform:translateX(-110px);}46%{opacity:0.55;transform:translateX(940px);}50%,58%{opacity:0;transform:translateX(-260px);}62%{opacity:0.45;transform:translateX(-110px);}78%{opacity:0.45;transform:translateX(940px);}82%,100%{opacity:0;transform:translateX(940px);}}`,
    `@keyframes metaFade{0%,8%{opacity:0;transform:translateY(6px);}16%,87%{opacity:1;transform:translateY(0);}93%,100%{opacity:0;transform:translateY(4px);}}`,
  ].join('\n');

  const roleY = location ? 356 : 368;
  const locationMarkup = location
    ? `<g data-role="location" transform="translate(422 376)">
         <g class="meta">
           <rect x="0" y="2" width="10" height="10" rx="2" fill="${theme.squares[2]}"/>
           <rect x="3" y="5" width="4" height="4" rx="1" fill="${theme.card}"/>
           <text x="18" y="12" font-size="14" fill="${theme.secondary}">${escapeXml(location)}</text>
         </g>
       </g>`
    : '';

  const body = `
  <defs>
    <clipPath id="nameClip">
      ${clipRects.join('')}
    </clipPath>
    <linearGradient id="sheenGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${sheenColor}" stop-opacity="0"/>
      <stop offset="45%" stop-color="${sheenColor}" stop-opacity="0.85"/>
      <stop offset="55%" stop-color="${sheenColor}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${sheenColor}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Left 40x40 logo mosaic -->
  <rect class="frame" x="${frameX}" y="${frameY}" width="${frameSize}" height="${frameSize}" rx="12"/>
  <path class="m0-path" d="${emptyPathParts.join('')}"/>
  <g>${mosaicSquares.join('')}</g>

  <!-- Right pixel-font header -->
  <g class="meta">
    <rect x="422" y="38" width="9" height="9" rx="2" fill="${theme.squares[1]}"/>
    <rect x="434" y="38" width="9" height="9" rx="2" fill="${theme.squares[2]}"/>
    <rect x="446" y="38" width="9" height="9" rx="2" fill="${theme.squares[4]}"/>
    <text x="466" y="47" font-size="13.5" font-weight="500" fill="${theme.secondary}" letter-spacing="0.4">${escapeXml(handle)}</text>
  </g>

  <g>${bgSquares.join('')}</g>
  <g>${litSquares.join('')}</g>
  <g clip-path="url(#nameClip)">
    <g transform="skewX(-20)">
      <rect class="sheen" x="${pOx}" y="${pOy - 10}" width="220" height="290" fill="url(#sheenGrad)"/>
    </g>
  </g>

  <g class="meta">
    <rect x="422" y="${roleY - 12}" width="10" height="10" rx="2.5" fill="${theme.accent}"/>
    <text x="442" y="${roleY}" font-size="21" font-weight="400" fill="${theme.text}">${escapeXml(role)}</text>
  </g>
  ${locationMarkup}`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: `${shortName} — ${role}`,
  });
}
