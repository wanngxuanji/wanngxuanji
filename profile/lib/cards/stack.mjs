import { buildCardSvg, escapeXml, renderIconSvg } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';
import { getIcon } from '../icons.mjs';

export async function renderStackCard({ config, theme }) {
  const width = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileW = 138;
  const tileH = 86;
  const gapX = 14.85;
  const gapY = 14;
  const startX = 36;
  const startY = 74;
  const height = startY + rows * tileH + (rows - 1) * gapY + 26;

  const headerLeft = 'STACK';
  const headerRight = `${tools.length} tools`;
  const labels = tools.map((name) => {
    const str = String(name || '');
    return str.length > 15 ? `${str.slice(0, 14)}…` : str;
  });

  const usedText = `${headerLeft}${headerRight}${labels.join('')}`;
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700] });

  const tileFill = theme.mode === 'dark' ? '#0F1B2B' : '#E7F2FD';
  const tilesMarkup = tools
    .map((name, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = startX + c * (tileW + gapX);
      const y = startY + r * (tileH + gapY);
      const icon = getIcon(name);
      const delay = (idx * 0.085).toFixed(3);
      const label = labels[idx];
      const iconSvg = renderIconSvg(icon, {
        x: x + (tileW - 26) / 2,
        y: y + 16,
        size: 26,
        color: theme.accent,
      });

      return `<g class="tile" style="animation-delay:${delay}s">
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tileW}" height="${tileH}" rx="10" fill="${tileFill}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${(x + tileW - 14).toFixed(1)}" y="${(y + 8).toFixed(1)}" width="6" height="6" rx="1.5" fill="${theme.squares[2]}"/>
        ${iconSvg}
        <text x="${(x + tileW / 2).toFixed(1)}" y="${(y + 68).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="500" fill="${theme.text}">${escapeXml(label)}</text>
      </g>`;
    })
    .join('\n');

  const styles = [
    `.divider{stroke:${theme.border};stroke-width:1;}`,
    `.tile{opacity:1;transform-box:fill-box;transform-origin:center;animation:tileFlip 11s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `@keyframes tileFlip{0%{opacity:0;transform:scaleX(0.05) scaleY(0.88);}7%{opacity:1;transform:scaleX(1.03) scaleY(1);}10%,83%{opacity:1;transform:scaleX(1) scaleY(1);}90%,100%{opacity:0;transform:scaleX(0.05) scaleY(0.88);}}`,
  ].join('\n');

  const body = `
  <g>
    <rect x="36" y="26" width="9" height="9" rx="2" fill="${theme.squares[1]}"/>
    <rect x="48" y="26" width="9" height="9" rx="2" fill="${theme.squares[3]}"/>
    <rect x="60" y="26" width="9" height="9" rx="2" fill="${theme.squares[4]}"/>
    <text x="80" y="35" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="1.6">${headerLeft}</text>
    <text x="1244" y="35" text-anchor="end" font-size="12.5" fill="${theme.secondary}">${escapeXml(headerRight)}</text>
    <line class="divider" x1="36" y1="54" x2="1244" y2="54"/>
  </g>
  ${tilesMarkup}`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: `Tech Stack (${tools.length} tools)`,
  });
}
