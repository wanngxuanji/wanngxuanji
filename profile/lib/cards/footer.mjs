import { buildCardSvg, escapeXml } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';

export async function renderFooterCard({ theme }) {
  const width = 1280;
  const height = 116;
  const promptText = '$';
  const cmdText = 'git push origin main';
  const doneText = 'Everything up-to-date';
  const usedText = `${promptText}${cmdText}${doneText}`;
  const fontCss = await embedCardFonts({
    text: doneText,
    weights: [500, 700],
    monoText: `${promptText}${cmdText}`,
    monoWeights: [400, 500],
  });

  const totalBars = 48;
  const buckets = 24;
  const ox = 36;
  const oy = 64;
  const step = 25.25;
  const sq = 19.5;
  const rx = 4;

  const trackRects = [];
  const fillRects = [];
  for (let i = 0; i < totalBars; i++) {
    const x = ox + i * step;
    const shadeIdx = Math.min(4, 1 + Math.floor((i / totalBars) * 4));
    const bucket = Math.min(buckets - 1, Math.floor((i / totalBars) * buckets));
    trackRects.push(
      `<rect x="${x.toFixed(1)}" y="${oy}" width="${sq}" height="${sq}" rx="${rx}" fill="${theme.squares[0]}"/>`
    );
    fillRects.push(
      `<rect class="bar f${shadeIdx} bf${bucket}" x="${x.toFixed(1)}" y="${oy}" width="${sq}" height="${sq}" rx="${rx}"/>`
    );
  }

  // Synchronized per-bucket bar fill: bars fill 2%-22%, "Everything up-to-date" reveals 21%-26%, all hold through 87% and clear together 87%-93%
  const bucketCss = [];
  for (let i = 0; i < buckets; i++) {
    const s = (2 + (i / (buckets - 1)) * 17).toFixed(1);
    const e = (Number(s) + 3.5).toFixed(1);
    bucketCss.push(
      `.bf${i}{animation:bfk${i} 10s cubic-bezier(0.22,1,0.36,1) infinite;}@keyframes bfk${i}{0%,${s}%{opacity:0;transform:scale(0.35);}${e}%,87%{opacity:1;transform:scale(1);}93%,100%{opacity:0;transform:scale(0.4);}}`
    );
  }

  const styles = [
    `.f1{fill:${theme.squares[1]};}`,
    `.f2{fill:${theme.squares[2]};}`,
    `.f3{fill:${theme.squares[3]};}`,
    `.f4{fill:${theme.squares[4]};}`,
    `.bar{opacity:1;transform-box:fill-box;transform-origin:center;}`,
    `.done{opacity:1;animation:doneShow 10s ease-out infinite;}`,
    ...bucketCss,
    `@keyframes doneShow{0%,21%{opacity:0;transform:translateX(8px);}26%,87%{opacity:1;transform:translateX(0);}93%,100%{opacity:0;transform:translateX(4px);}}`,
  ].join('\n');

  const body = `
  <g>
    <text class="mono" x="36" y="42" font-size="15" font-weight="500" fill="${theme.accent}">${promptText}</text>
    <text class="mono" x="56" y="42" font-size="15" font-weight="400" fill="${theme.text}">${escapeXml(cmdText)}</text>
    <g class="done">
      <rect x="1078" y="31" width="10" height="10" rx="2.5" fill="${theme.accent}"/>
      <text x="1244" y="42" text-anchor="end" font-size="14.5" font-weight="500" fill="${theme.accent}">${escapeXml(doneText)}</text>
    </g>
  </g>
  <g>${trackRects.join('')}</g>
  <g>${fillRects.join('')}</g>`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: 'git push origin main — Everything up-to-date',
  });
}
