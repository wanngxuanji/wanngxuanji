import { buildCardSvg, escapeXml } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';

export async function renderLanguagesCard({ data, theme }) {
  const width = 630;
  const height = 310;
  const languages = (data?.languages ?? []).slice(0, 7);
  const isSample = Boolean(data?.isSample);
  const headerTitle = 'LANGUAGES';
  const emptyText = 'No language data';

  // Map 100 squares (1 square = 1%) to language color slots
  const cellColors = [];
  languages.forEach((lang, idx) => {
    const color = theme.langPalette[idx % theme.langPalette.length];
    const count = Math.max(0, Math.round(Number(lang.percent ?? 0)));
    for (let i = 0; i < count && cellColors.length < 100; i++) {
      cellColors.push(color);
    }
  });
  while (cellColors.length < 100) {
    cellColors.push(theme.squares[0]);
  }

  const usedText = [
    headerTitle,
    isSample ? 'Sample data' : '',
    languages.length === 0 ? emptyText : '',
    ...languages.map((l) => `${l.name}${l.percent}%`),
  ].join('');
  const monoText = languages.map((l) => `${l.percent}%`).join('');
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700], monoText, monoWeights: [500] });

  const gridOx = 32;
  const gridOy = 76;
  const step = 20.6;
  const sq = 16.4;
  const rx = 3.2;

  const gridRects = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridOx + c * step;
    const y = gridOy + r * step;
    const bucket = Math.min(24, Math.floor(i / 4));
    gridRects.push(
      `<rect class="cell lb${bucket}" data-cell="${i}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="${rx}" fill="${cellColors[i]}"/>`
    );
  }

  const bucketCss = [];
  for (let i = 0; i <= 24; i++) {
    bucketCss.push(`.lb${i}{animation-delay:${(0.08 + i * 0.055).toFixed(3)}s;}`);
  }

  const legendMarkup =
    languages.length === 0
      ? `<text x="272" y="182" font-size="13.5" fill="${theme.secondary}">${emptyText}</text>`
      : languages
          .map((lang, idx) => {
            const y = 92 + idx * 29;
            const color = theme.langPalette[idx % theme.langPalette.length];
            const delay = (0.25 + idx * 0.14).toFixed(2);
            const nameStr = lang.name.length > 18 ? `${lang.name.slice(0, 17)}…` : lang.name;
            return `<g class="leg" style="animation-delay:${delay}s">
              <rect x="272" y="${y - 11}" width="13" height="13" rx="3" fill="${color}"/>
              <text x="296" y="${y}" font-size="14" font-weight="500" fill="${theme.text}">${escapeXml(nameStr)}</text>
              <text class="mono" x="596" y="${y}" text-anchor="end" font-size="13.5" font-weight="500" fill="${theme.secondary}">${lang.percent}%</text>
              <line x1="272" y1="${y + 10}" x2="596" y2="${y + 10}" stroke="${theme.border}" stroke-width="0.7" opacity="0.55"/>
            </g>`;
          })
          .join('\n');

  const styles = [
    `.divider{stroke:${theme.border};stroke-width:1;}`,
    `.cell{opacity:1;transform-box:fill-box;transform-origin:center;animation:cellIn 13s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `.leg{opacity:1;animation:legIn 13s ease-out infinite both;}`,
    ...bucketCss,
    `@keyframes cellIn{0%{opacity:0;transform:scale(0.35);}6%,84%{opacity:1;transform:scale(1);}91%,100%{opacity:0;transform:scale(0.45);}}`,
    `@keyframes legIn{0%{opacity:0;transform:translateX(8px);}9%,84%{opacity:1;transform:translateX(0);}91%,100%{opacity:0;transform:translateX(6px);}}`,
  ].join('\n');

  const sampleBadge = isSample
    ? `<g transform="translate(496 19)">
         <rect x="0" y="0" width="104" height="22" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
         <text x="52" y="15" text-anchor="middle" font-size="10.5" fill="${theme.secondary}">Sample data</text>
       </g>`
    : '';

  const body = `
  <g>
    <rect x="30" y="25" width="9" height="9" rx="2" fill="${theme.squares[1]}"/>
    <rect x="42" y="25" width="9" height="9" rx="2" fill="${theme.squares[3]}"/>
    <rect x="54" y="25" width="9" height="9" rx="2" fill="${theme.squares[4]}"/>
    <text x="74" y="34" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="1.6">${headerTitle}</text>
    ${sampleBadge}
    <line class="divider" x1="30" y1="52" x2="600" y2="52"/>
  </g>
  <g>${gridRects.join('')}</g>
  ${legendMarkup}`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: 'Top Languages',
  });
}
