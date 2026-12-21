import { buildCardSvg, escapeXml, wrapText } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';

const LANG_COLORS = {
  Python: '#3572A5',
  JavaScript: '#E5C04B',
  TypeScript: '#3178C6',
  HTML: '#E34C26',
  CSS: '#663399',
  Rust: '#DEA584',
  Go: '#00ADD8',
  Shell: '#89E051',
  PowerShell: '#2671BE',
};

export async function renderProjectsHeaderCard({ theme }) {
  const width = 1280;
  const height = 64;
  const titleText = 'PROJECTS';
  const subText = 'Selected repositories';
  const fontCss = await embedCardFonts({ text: `${titleText}${subText}`, weights: [400, 500, 700] });

  const squares = [];
  for (let i = 0; i < 6; i++) {
    const shade = theme.squares[Math.min(4, 1 + Math.floor((i / 6) * 4))];
    squares.push(
      `<rect class="ph-sq" style="animation-delay:${(i * 0.08).toFixed(2)}s" x="${36 + i * 13}" y="27" width="9.5" height="9.5" rx="2.2" fill="${shade}"/>`
    );
  }

  const styles = [
    `.ph-sq{opacity:1;transform-box:fill-box;transform-origin:center;animation:phPop 11s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `.ph-txt{opacity:1;animation:phTxt 11s ease-out infinite both;}`,
    `@keyframes phPop{0%{opacity:0;transform:scale(0.35);}8%,84%{opacity:1;transform:scale(1);}91%,100%{opacity:0;transform:scale(0.45);}}`,
    `@keyframes phTxt{0%{opacity:0;transform:translateX(-6px);}10%,84%{opacity:1;transform:translateX(0);}91%,100%{opacity:0;transform:translateX(4px);}}`,
  ].join('\n');

  const body = `
  <g>${squares.join('')}</g>
  <text class="ph-txt" x="128" y="37" font-size="14" font-weight="700" fill="${theme.text}" letter-spacing="2">${titleText}</text>
  <text class="ph-txt" x="1244" y="36" text-anchor="end" font-size="12.5" fill="${theme.secondary}">${subText}</text>`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: 'Projects',
  });
}

export async function renderProjectCard({ project, index = 0, theme }) {
  const width = 630;
  const height = 204;
  const name = String(project?.name || 'repository');
  const descLines = wrapText(project?.description || '', 54, 2);
  const language = String(project?.language || 'Code');
  const tags = (project?.tags || []).slice(0, 3).map((t) => String(t));

  const usedText = [name, ...descLines, language, ...tags].join('');
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700] });

  const langColor = LANG_COLORS[language] || theme.accent;
  const phaseOffset = index * 0.16;

  // Decorative top-right rippling square strip (10 squares)
  const decoSquares = [];
  for (let i = 0; i < 10; i++) {
    const shade = theme.squares[(i + index) % 5];
    const delay = (phaseOffset + i * 0.055).toFixed(3);
    decoSquares.push(
      `<rect class="p-sq" style="animation-delay:${delay}s" x="${474 + i * 12.5}" y="28" width="9" height="9" rx="2" fill="${shade}"/>`
    );
  }

  // Compute right-aligned tag pills cleanly without clipping
  const pills = [];
  let cursorX = 598;
  for (let i = tags.length - 1; i >= 0; i--) {
    const tag = tags[i];
    const pillW = Math.max(46, Math.round(tag.length * 7.4 + 20));
    cursorX -= pillW;
    const delay = (phaseOffset + 0.35 + i * 0.08).toFixed(3);
    pills.unshift(
      `<g data-role="project-tag" transform="translate(${cursorX} 152)">
         <g class="p-item" style="animation-delay:${delay}s">
           <rect x="0" y="0" width="${pillW}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
           <text x="${(pillW / 2).toFixed(1)}" y="16" text-anchor="middle" font-size="11.5" fill="${theme.secondary}">${escapeXml(tag)}</text>
         </g>
       </g>`
    );
    cursorX -= 8;
  }

  const descMarkup = descLines
    .map(
      (line, i) =>
        `<text class="p-item" style="animation-delay:${(phaseOffset + 0.22 + i * 0.08).toFixed(3)}s" x="30" y="${88 + i * 23}" font-size="13.5" fill="${theme.secondary}">${escapeXml(line)}</text>`
    )
    .join('\n');

  const styles = [
    `.divider{stroke:${theme.border};stroke-width:1;}`,
    `.p-sq{opacity:1;transform-box:fill-box;transform-origin:center;animation:pSq 12s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `.p-item{opacity:1;animation:pFade 12s cubic-bezier(0.22,1,0.36,1) infinite both;}`,
    `@keyframes pSq{0%{opacity:0;transform:scale(0.3);}7%,84%{opacity:1;transform:scale(1);}91%,100%{opacity:0;transform:scale(0.4);}}`,
    `@keyframes pFade{0%{opacity:0;transform:translateY(6px);}9%,84%{opacity:1;transform:translateY(0);}91%,100%{opacity:0;transform:translateY(4px);}}`,
  ].join('\n');

  const body = `
  <g class="p-item" style="animation-delay:${(phaseOffset + 0.08).toFixed(3)}s">
    <rect x="30" y="25" width="16" height="16" rx="4" fill="${theme.squares[0]}" stroke="${theme.accent}" stroke-width="1.3"/>
    <rect x="35" y="30" width="6" height="6" rx="1.5" fill="${theme.accent}"/>
    <text x="56" y="39" font-size="17.5" font-weight="700" fill="${theme.text}">${escapeXml(name)}</text>
  </g>
  <g>${decoSquares.join('')}</g>
  <line class="divider" x1="30" y1="56" x2="600" y2="56"/>

  ${descMarkup}

  <g class="p-item" style="animation-delay:${(phaseOffset + 0.34).toFixed(3)}s">
    <rect x="30" y="158" width="12" height="12" rx="3" fill="${langColor}"/>
    <text x="50" y="168.5" font-size="13" font-weight="500" fill="${theme.text}">${escapeXml(language)}</text>
  </g>
  ${pills.join('\n')}`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: `${name} — ${project?.description || language}`,
  });
}
