import { buildCardSvg, escapeXml } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';

function normalizeItems(config) {
  if (Array.isArray(config.filmlist) && config.filmlist.length > 0) {
    return config.filmlist.slice(0, 6).map((item) => ({
      title: String(item.title || ''),
      seasons: String(item.seasons || ''),
    }));
  }
  return (config.about || []).slice(0, 6).map((item) => ({
    title: String(item.message || ''),
    seasons: String(item.date || ''),
  }));
}

function filmSquareIcon(x, y, theme) {
  return `<g transform="translate(${x} ${y})">
    <rect x="0" y="0" width="24" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
    <rect x="3.5" y="4.5" width="2.4" height="2.4" rx="0.6" fill="${theme.squares[2]}"/>
    <rect x="3.5" y="10.8" width="2.4" height="2.4" rx="0.6" fill="${theme.squares[2]}"/>
    <rect x="3.5" y="17.1" width="2.4" height="2.4" rx="0.6" fill="${theme.squares[2]}"/>
    <rect x="18.1" y="4.5" width="2.4" height="2.4" rx="0.6" fill="${theme.squares[2]}"/>
    <rect x="18.1" y="10.8" width="2.4" height="2.4" rx="0.6" fill="${theme.squares[2]}"/>
    <rect x="18.1" y="17.1" width="2.4" height="2.4" rx="0.6" fill="${theme.squares[2]}"/>
    <path d="M9.6 8.3L15.6 12L9.6 15.7Z" fill="${theme.accent}"/>
  </g>`;
}

export async function renderAboutCard({ config, theme }) {
  const width = 1280;
  const items = normalizeItems(config);
  const rowGap = 44;
  const firstRowY = 98;
  const height = Math.max(230, firstRowY + Math.max(0, items.length - 1) * rowGap + 42);

  const headerLeft = 'MY FILMLIST';
  const headerRight = `${items.length} series`;

  const sansText = [headerLeft, headerRight, ...items.map((i) => i.title)].join('');
  const monoText = items.map((i) => i.seasons).join('');
  const fontCss = await embedCardFonts({
    text: sansText,
    weights: [400, 500, 700],
    monoText,
    monoWeights: [500],
  });

  const lineStartY = firstRowY;
  const lineEndY = firstRowY + Math.max(1, items.length - 1) * rowGap;
  const lineLen = Math.max(20, lineEndY - lineStartY);

  const rowKeyframes = [];
  const rowsMarkup = items
    .map((item, idx) => {
      const y = firstRowY + idx * rowGap;
      const startPct = (3 + idx * 3.5).toFixed(1);
      const endPct = (Number(startPct) + 6).toFixed(1);
      rowKeyframes.push(
        `.r${idx}{opacity:1;animation:rk${idx} 12s cubic-bezier(0.22,1,0.36,1) infinite;}@keyframes rk${idx}{0%,${startPct}%{opacity:0;transform:translateX(-10px);}${endPct}%,87%{opacity:1;transform:translateX(0);}93%,100%{opacity:0;transform:translateX(6px);}}`
      );
      const nodeFill = idx === 0 ? theme.accent : theme.squares[3];
      const pillW = Math.max(58, Math.round(item.seasons.length * 8.2 + 22));
      const pillX = 1244 - pillW;

      return `<g class="r${idx}">
        <rect x="44" y="${y - 8}" width="16" height="16" rx="4" fill="${theme.card}"/>
        <rect x="46.5" y="${y - 5.5}" width="11" height="11" rx="2.8" fill="${nodeFill}"/>
        ${filmSquareIcon(80, y - 12, theme)}
        <text x="118" y="${y + 5.5}" font-size="16" font-weight="500" fill="${theme.text}">${escapeXml(item.title)}</text>
        ${
          item.seasons
            ? `<g transform="translate(${pillX} ${y - 12})">
                 <rect x="0" y="0" width="${pillW}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
                 <text class="mono" x="${(pillW / 2).toFixed(1)}" y="16" text-anchor="middle" font-size="12" font-weight="500" fill="${theme.accent}">${escapeXml(item.seasons)}</text>
               </g>`
            : ''
        }
      </g>`;
    })
    .join('\n');

  const styles = [
    `.divider{stroke:${theme.border};stroke-width:1;}`,
    `.branch{stroke:${theme.squares[2]};stroke-width:2.5;stroke-linecap:round;stroke-dasharray:${lineLen};stroke-dashoffset:0;animation:drawLine 12s cubic-bezier(0.22,1,0.36,1) infinite;}`,
    ...rowKeyframes,
    `@keyframes drawLine{0%{stroke-dashoffset:${lineLen};opacity:0.4;}16%,87%{stroke-dashoffset:0;opacity:1;}93%,100%{stroke-dashoffset:${lineLen};opacity:0;}}`,
  ].join('\n');

  const body = `
  <g>
    <rect x="36" y="26" width="9" height="9" rx="2" fill="${theme.squares[1]}"/>
    <rect x="48" y="26" width="9" height="9" rx="2" fill="${theme.squares[3]}"/>
    <rect x="60" y="26" width="9" height="9" rx="2" fill="${theme.squares[4]}"/>
    <text x="80" y="35" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="1.6">${headerLeft}</text>
    <text x="1244" y="35" text-anchor="end" font-size="12.5" font-weight="500" fill="${theme.secondary}">${escapeXml(headerRight)}</text>
    <line class="divider" x1="36" y1="54" x2="1244" y2="54"/>
  </g>
  <line class="branch" x1="52" y1="${lineStartY}" x2="52" y2="${lineEndY}"/>
  ${rowsMarkup}`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: 'My Filmlist',
  });
}
