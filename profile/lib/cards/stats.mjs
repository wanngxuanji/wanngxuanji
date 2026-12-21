import { buildCardSvg, escapeXml } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';
import { logBarBlocks } from '../metrics.mjs';

function formatCount(n) {
  const num = Number(n ?? 0);
  if (!Number.isFinite(num)) return '0';
  if (num >= 10000) return `${(num / 1000).toFixed(1)}k`;
  return num.toLocaleString('en-US');
}

export async function renderStatsCard({ data, theme }) {
  const width = 630;
  const height = 310;
  const stats = data?.stats ?? { commits: 0, prs: 0, issues: 0, stars: 0, repos: 0, followers: 0 };
  const isSample = Boolean(data?.isSample);

  const metrics = [
    { label: 'Commits', value: Number(stats.commits ?? 0) },
    { label: 'PRs', value: Number(stats.prs ?? 0) },
    { label: 'Issues', value: Number(stats.issues ?? 0) },
    { label: 'Stars', value: Number(stats.stars ?? 0) },
    { label: 'Repos', value: Number(stats.repos ?? 0) },
  ];

  const maxRef = Math.max(100, ...metrics.map((m) => m.value));
  const maxBlocks = 10;
  const followersLabel = `${formatCount(stats.followers ?? 0)} followers`;
  const headerTitle = 'STATS';

  const usedText = [
    headerTitle,
    isSample ? 'Sample data' : '',
    followersLabel,
    ...metrics.map((m) => `${m.label}${formatCount(m.value)}`),
  ].join('');
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700] });

  const colSpacing = 112;
  const firstColCenter = 91;
  const blockW = 54;
  const blockH = 11.5;
  const blockGap = 4;
  const baseBottomY = 256;

  const towersMarkup = metrics
    .map((m, colIdx) => {
      const cx = firstColCenter + colIdx * colSpacing;
      const bx = cx - blockW / 2;
      const blocks = logBarBlocks(m.value, maxRef, maxBlocks);
      const valText = formatCount(m.value);

      const tracks = [];
      const filled = [];
      for (let b = 0; b < maxBlocks; b++) {
        const y = baseBottomY - (b + 1) * blockH - b * blockGap;
        tracks.push(
          `<rect x="${bx.toFixed(1)}" y="${y.toFixed(1)}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.squares[0]}" opacity="0.55"/>`
        );
        if (b < blocks) {
          const shadeIdx = Math.min(4, 1 + Math.floor((b / Math.max(1, maxBlocks - 1)) * 3.5));
          const delay = (0.12 + colIdx * 0.14 + b * 0.055).toFixed(3);
          filled.push(
            `<rect class="blk s${shadeIdx}" style="animation-delay:${delay}s" x="${bx.toFixed(1)}" y="${y.toFixed(1)}" width="${blockW}" height="${blockH}" rx="3"/>`
          );
        }
      }

      const topY =
        blocks > 0
          ? baseBottomY - blocks * blockH - (blocks - 1) * blockGap - 10
          : baseBottomY - 10;
      const numDelay = (0.28 + colIdx * 0.14 + blocks * 0.055).toFixed(3);

      return `<g>
        ${tracks.join('')}
        ${filled.join('')}
        <text class="val" style="animation-delay:${numDelay}s" x="${cx.toFixed(1)}" y="${topY.toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" fill="${theme.text}">${escapeXml(valText)}</text>
        <text x="${cx.toFixed(1)}" y="282" text-anchor="middle" font-size="12" fill="${theme.secondary}">${escapeXml(m.label)}</text>
      </g>`;
    })
    .join('\n');

  const styles = [
    `.divider{stroke:${theme.border};stroke-width:1;}`,
    `.s1{fill:${theme.squares[1]};}`,
    `.s2{fill:${theme.squares[2]};}`,
    `.s3{fill:${theme.squares[3]};}`,
    `.s4{fill:${theme.squares[4]};}`,
    `.blk{opacity:1;animation:dropIn 12s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `.val{opacity:1;animation:numPop 12s ease-out infinite both;}`,
    `@keyframes dropIn{0%{opacity:0;transform:translateY(-22px);}7%,84%{opacity:1;transform:translateY(0);}91%,100%{opacity:0;transform:translateY(8px);}}`,
    `@keyframes numPop{0%{opacity:0;transform:translateY(-8px);}8%,84%{opacity:1;transform:translateY(0);}91%,100%{opacity:0;transform:translateY(4px);}}`,
  ].join('\n');

  const sampleBadge = isSample
    ? `<g transform="translate(496 19)">
         <rect x="0" y="0" width="104" height="22" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
         <text x="52" y="15" text-anchor="middle" font-size="10.5" fill="${theme.secondary}">Sample data</text>
       </g>`
    : `<text x="600" y="34" text-anchor="end" font-size="11.5" fill="${theme.secondary}">${escapeXml(followersLabel)}</text>`;

  const body = `
  <g>
    <rect x="30" y="25" width="9" height="9" rx="2" fill="${theme.squares[1]}"/>
    <rect x="42" y="25" width="9" height="9" rx="2" fill="${theme.squares[3]}"/>
    <rect x="54" y="25" width="9" height="9" rx="2" fill="${theme.squares[4]}"/>
    <text x="74" y="34" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="1.6">${headerTitle}</text>
    ${sampleBadge}
    <line class="divider" x1="30" y1="52" x2="600" y2="52"/>
  </g>
  ${towersMarkup}`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: 'GitHub Stats',
  });
}
