import { buildCardSvg, escapeXml } from '../svg.mjs';
import { embedCardFonts } from '../font.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtShortDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function fmtRange(start, end) {
  if (!start || !end) return 'No active streak';
  if (start === end) return fmtShortDate(start);
  const [y1, m1, d1] = start.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  if (y1 === y2) {
    return `${MONTHS[m1 - 1]} ${d1} – ${MONTHS[m2 - 1]} ${d2}, ${y2}`;
  }
  return `${MONTHS[m1 - 1]} ${d1}, ${y1} – ${MONTHS[m2 - 1]} ${d2}, ${y2}`;
}

export async function renderStreakCard({ data, theme }) {
  const width = 1280;
  const height = 308;
  const weeks = (data?.calendar?.weeks ?? []).slice(-53);
  const totalContrib = Number(data?.calendar?.totalContributions ?? 0);
  const cur = data?.streaks?.current ?? { count: 0, start: null, end: null };
  const lng = data?.streaks?.longest ?? { count: 0, start: null, end: null };
  const isSample = Boolean(data?.isSample);

  const headerTitle = 'CONTRIBUTION STREAK';
  const totalRange = fmtRange(data?.calendar?.startDate, data?.calendar?.endDate);
  const curRange = fmtRange(cur.start, cur.end);
  const lngRange = fmtRange(lng.start, lng.end);
  const totalStr = totalContrib.toLocaleString('en-US');
  const curStr = `${cur.count} ${cur.count === 1 ? 'day' : 'days'}`;
  const lngStr = `${lng.count} ${lng.count === 1 ? 'day' : 'days'}`;

  const gridOx = 36;
  const gridOy = 104;
  const cellStep = 16.5;
  const cellSq = 12.6;
  const cellRx = 2.8;

  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((week, wIdx) => {
    const firstDay = week[0];
    if (!firstDay?.date) return;
    const m = Number(firstDay.date.split('-')[1]) - 1;
    if (m !== lastMonth && wIdx < weeks.length - 1) {
      lastMonth = m;
      monthLabels.push({ x: gridOx + wIdx * cellStep, label: MONTHS[m] });
    }
  });

  const usedText = [
    headerTitle,
    isSample ? 'Sample data' : '',
    'Less',
    'More',
    'Longest streak',
    'TOTAL CONTRIBUTIONS',
    'CURRENT STREAK',
    'LONGEST STREAK',
    totalStr,
    curStr,
    lngStr,
    totalRange,
    curRange,
    lngRange,
    ...monthLabels.map((m) => m.label),
  ].join('');
  const fontCss = await embedCardFonts({ text: usedText, weights: [400, 500, 700] });

  const baseRects = [];
  const streakDays = [];
  const calBuckets = 18;

  weeks.forEach((week, wIdx) => {
    const colBucket = Math.min(calBuckets - 1, Math.floor((wIdx / Math.max(1, weeks.length)) * calBuckets));
    week.forEach((day, dIdx) => {
      const x = gridOx + wIdx * cellStep;
      const y = gridOy + dIdx * cellStep;
      const lvl = Math.max(0, Math.min(4, Number(day.level ?? 0)));
      baseRects.push(
        `<rect class="cal c${lvl} wb${colBucket}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSq}" height="${cellSq}" rx="${cellRx}"/>`
      );
      if (lng.start && lng.end && day.date >= lng.start && day.date <= lng.end && day.count > 0) {
        streakDays.push({ x, y });
      }
    });
  });

  // Synchronized per-bucket streak ignition (caps cleanly into 13%-26% regardless of streak length)
  const stBuckets = Math.min(24, Math.max(1, streakDays.length));
  const streakRects = streakDays.map((pt, idx) => {
    const bucket = Math.min(stBuckets - 1, Math.floor((idx / Math.max(1, streakDays.length)) * stBuckets));
    return `<rect class="st-hit sb${bucket}" x="${(pt.x - 0.8).toFixed(1)}" y="${(pt.y - 0.8).toFixed(1)}" width="${(cellSq + 1.6).toFixed(1)}" height="${(cellSq + 1.6).toFixed(1)}" rx="${(cellRx + 0.4).toFixed(1)}"/>`;
  });

  // All layers share the exact 87%-93% clear window -> >=61% simultaneous full-card hold, zero wraparound
  const bucketCss = [];
  for (let i = 0; i < calBuckets; i++) {
    const s = (0.5 + (i / Math.max(1, calBuckets - 1)) * 9.5).toFixed(1);
    const e = (Number(s) + 3.5).toFixed(1);
    bucketCss.push(
      `.wb${i}{animation:wbk${i} 14s ease-out infinite;}@keyframes wbk${i}{0%,${s}%{opacity:0;transform:scale(0.4);}${e}%,87%{opacity:1;transform:scale(1);}93%,100%{opacity:0;transform:scale(0.5);}}`
    );
  }
  for (let i = 0; i < stBuckets; i++) {
    const frac = stBuckets > 1 ? i / (stBuckets - 1) : 0;
    const s = (13.5 + frac * 11).toFixed(1);
    const p = (Number(s) + 2.2).toFixed(1);
    const e = (Number(s) + 3.8).toFixed(1);
    bucketCss.push(
      `.sb${i}{animation:sbk${i} 14s cubic-bezier(0.22,1,0.36,1) infinite;}@keyframes sbk${i}{0%,${s}%{opacity:0;transform:scale(0.45);}${p}%{opacity:1;transform:scale(1.18);}${e}%,87%{opacity:1;transform:scale(1);}93%,100%{opacity:0;transform:scale(0.45);}}`
    );
  }

  const styles = [
    `.divider{stroke:${theme.border};stroke-width:1;}`,
    `.c0{fill:${theme.squares[0]};}`,
    `.c1{fill:${theme.squares[1]};}`,
    `.c2{fill:${theme.squares[2]};}`,
    `.c3{fill:${theme.squares[3]};}`,
    `.c4{fill:${theme.squares[4]};}`,
    `.cal,.st-hit{opacity:1;transform-box:fill-box;transform-origin:center;}`,
    `.st-hit{fill:${theme.streakHighlight};stroke:${theme.accent};stroke-width:1;}`,
    `.stat-c0{opacity:1;animation:stCol0 14s ease-out infinite;}`,
    `.stat-c1{opacity:1;animation:stCol1 14s ease-out infinite;}`,
    `.stat-c2{opacity:1;animation:stCol2 14s ease-out infinite;}`,
    ...bucketCss,
    `@keyframes stCol0{0%,3%{opacity:0;transform:translateX(8px);}11%,87%{opacity:1;transform:translateX(0);}93%,100%{opacity:0;transform:translateX(6px);}}`,
    `@keyframes stCol1{0%,6%{opacity:0;transform:translateX(8px);}14%,87%{opacity:1;transform:translateX(0);}93%,100%{opacity:0;transform:translateX(6px);}}`,
    `@keyframes stCol2{0%,9%{opacity:0;transform:translateX(8px);}17%,87%{opacity:1;transform:translateX(0);}93%,100%{opacity:0;transform:translateX(6px);}}`,
  ].join('\n');

  const sampleBadge = isSample
    ? `<g transform="translate(1134 19)">
         <rect x="0" y="0" width="110" height="22" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>
         <text x="55" y="15" text-anchor="middle" font-size="11" fill="${theme.secondary}">Sample data</text>
       </g>`
    : '';

  const legendX = 36;
  const legendY = 250;
  const legendSquares = theme.squares
    .map(
      (color, idx) =>
        `<rect x="${legendX + 42 + idx * 17}" y="${legendY - 10}" width="12.6" height="12.6" rx="2.8" fill="${color}"/>`
    )
    .join('');

  const body = `
  <g>
    <rect x="36" y="26" width="9" height="9" rx="2" fill="${theme.squares[1]}"/>
    <rect x="48" y="26" width="9" height="9" rx="2" fill="${theme.squares[3]}"/>
    <rect x="60" y="26" width="9" height="9" rx="2" fill="${theme.squares[4]}"/>
    <text x="80" y="35" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="1.6">${headerTitle}</text>
    ${sampleBadge}
    <line class="divider" x1="36" y1="54" x2="1244" y2="54"/>
  </g>

  <!-- Month headers -->
  <g>
    ${monthLabels
      .map((m) => `<text x="${m.x.toFixed(1)}" y="92" font-size="11" fill="${theme.secondary}">${m.label}</text>`)
      .join('')}
  </g>

  <!-- 53x7 Year Calendar + Longest Streak highlight layer -->
  <g>${baseRects.join('')}</g>
  <g>${streakRects.join('')}</g>

  <!-- Calendar Legend -->
  <g>
    <text x="${legendX}" y="${legendY}" font-size="11" fill="${theme.secondary}">Less</text>
    ${legendSquares}
    <text x="${legendX + 132}" y="${legendY}" font-size="11" fill="${theme.secondary}">More</text>
    <rect x="${legendX + 196}" y="${legendY - 10}" width="12.6" height="12.6" rx="2.8" fill="${theme.streakHighlight}" stroke="${theme.accent}" stroke-width="1"/>
    <text x="${legendX + 216}" y="${legendY}" font-size="11" fill="${theme.secondary}">Longest streak</text>
  </g>

  <line class="divider" x1="934" y1="70" x2="934" y2="284"/>

  <!-- Right Streak Summary (all 3 rows consistently stacked: label -> value -> date) -->
  <g class="stat-c0">
    <text x="960" y="88" font-size="11" font-weight="700" fill="${theme.secondary}" letter-spacing="1.2">TOTAL CONTRIBUTIONS</text>
    <text x="960" y="114" font-size="22" font-weight="700" fill="${theme.text}">${escapeXml(totalStr)}</text>
    <text x="960" y="131" font-size="11" fill="${theme.secondary}">${escapeXml(totalRange)}</text>
  </g>
  <line class="divider" x1="960" y1="145" x2="1244" y2="145"/>
  <g class="stat-c1">
    <text x="960" y="165" font-size="11" font-weight="700" fill="${theme.secondary}" letter-spacing="1.2">CURRENT STREAK</text>
    <text x="960" y="191" font-size="22" font-weight="700" fill="${theme.accent}">${escapeXml(curStr)}</text>
    <text x="960" y="208" font-size="11" fill="${theme.secondary}">${escapeXml(curRange)}</text>
  </g>
  <line class="divider" x1="960" y1="222" x2="1244" y2="222"/>
  <g class="stat-c2">
    <text x="960" y="242" font-size="11" font-weight="700" fill="${theme.secondary}" letter-spacing="1.2">LONGEST STREAK</text>
    <text data-role="longest-value" x="960" y="268" font-size="22" font-weight="700" fill="${theme.text}">${escapeXml(lngStr)}</text>
    <text data-role="longest-date" x="960" y="285" font-size="11" fill="${theme.secondary}">${escapeXml(lngRange)}</text>
  </g>`;

  return buildCardSvg({
    width,
    height,
    theme,
    fontCss,
    styles,
    body,
    title: `Contribution Streak — ${totalStr} total, ${lngStr} longest`,
  });
}
