import { buildCardSvg, escapeXml, renderIconSvg } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';
import { getIcon } from '../icons.mjs';

export async function renderLinkCard({ link, index = 0, theme }) {
  const width = 305;
  const height = 96;
  const name = String(link?.name || 'Link');
  const handle = String(link?.handle || '');
  const icon = getIcon(link?.icon || name);
  const usedText = `${name}${handle}`;
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700] });

  const phase = index * 0.15;
  const tileFill = theme.mode === 'dark' ? '#0F1B2B' : '#E7F2FD';
  const iconSvg = renderIconSvg(icon, { x: 33, y: 35, size: 26, color: theme.accent });

  // 2x2 corner square accent
  const cornerSq = [
    { x: 268, y: 18, shade: theme.squares[1], d: phase + 0.08 },
    { x: 279, y: 18, shade: theme.squares[3], d: phase + 0.14 },
    { x: 268, y: 29, shade: theme.squares[2], d: phase + 0.2 },
    { x: 279, y: 29, shade: theme.squares[4], d: phase + 0.26 },
  ]
    .map(
      (s) =>
        `<rect class="lk-sq" style="animation-delay:${s.d.toFixed(2)}s" x="${s.x}" y="${s.y}" width="8" height="8" rx="2" fill="${s.shade}"/>`
    )
    .join('');

  const styles = [
    `.lk-tile{opacity:1;transform-box:fill-box;transform-origin:center;animation:lkPop 11s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `.lk-txt{opacity:1;animation:lkFade 11s ease-out infinite both;}`,
    `.lk-sq{opacity:1;transform-box:fill-box;transform-origin:center;animation:lkPop 11s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `@keyframes lkPop{0%{opacity:0;transform:scale(0.45);}8%,84%{opacity:1;transform:scale(1);}91%,100%{opacity:0;transform:scale(0.5);}}`,
    `@keyframes lkFade{0%{opacity:0;transform:translateX(-6px);}9%,84%{opacity:1;transform:translateX(0);}91%,100%{opacity:0;transform:translateX(4px);}}`,
  ].join('\n');

  const body = `
  <g class="lk-tile" style="animation-delay:${phase.toFixed(2)}s">
    <rect x="18" y="20" width="56" height="56" rx="11" fill="${tileFill}" stroke="${theme.border}" stroke-width="1.2"/>
    ${iconSvg}
  </g>
  <g class="lk-txt" style="animation-delay:${(phase + 0.12).toFixed(2)}s">
    <text x="90" y="${handle ? 44 : 53}" font-size="16" font-weight="700" fill="${theme.text}">${escapeXml(name)}</text>
    ${handle ? `<text x="90" y="65" font-size="12" fill="${theme.secondary}">${escapeXml(handle)}</text>` : ''}
  </g>
  <g>${cornerSq}</g>`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: `${name}${handle ? ` (${handle})` : ''}`,
  });
}
