import crypto from 'node:crypto';

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function shortHash(input) {
  return crypto.createHash('sha256').update(String(input ?? '')).digest('hex').slice(0, 7);
}

export function wrapText(text, maxChars = 48, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (lines.length === maxLines - 1) {
      const remaining = current ? `${current} ${word}` : word;
      const sliced = remaining.slice(0, Math.max(1, maxChars - 1)).trimEnd();
      lines.push(`${sliced}…`);
      return lines;
    }

    if (current) {
      lines.push(current);
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
    } else {
      lines.push(word.slice(0, maxChars));
      current = '';
    }
  }

  if (current) {
    if (lines.length >= maxLines) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = `${last.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
    } else {
      lines.push(current);
    }
  }

  return lines.slice(0, maxLines);
}

export function buildCardSvg({ width, height, theme, fontCss, styles = '', body, title = '' }) {
  const safeTitle = escapeXml(title);
  const baseCss = [
    fontCss,
    `text{font-family:'Plus Jakarta Sans','Noto CJK',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}`,
    `.mono{font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;}`,
    `.card-bg{fill:${theme.card};stroke:${theme.border};stroke-width:1.5;}`,
    styles,
    `@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation:none !important;transition:none !important;}}`,
  ]
    .filter(Boolean)
    .join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${safeTitle}">`,
    safeTitle ? `  <title>${safeTitle}</title>` : '',
    `  <style>`,
    baseCss,
    `  </style>`,
    `  <rect class="card-bg" x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" ry="14"/>`,
    body,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function validateSvgContent(svg) {
  const errors = [];
  if (typeof svg !== 'string' || !svg.trim()) {
    return { valid: false, errors: ['SVG content is empty'] };
  }

  const trimmed = svg.trim();
  if (!trimmed.startsWith('<svg') || !trimmed.endsWith('</svg>')) {
    errors.push('SVG must start with <svg and end with </svg>');
  }

  if (/<script\b/i.test(trimmed)) errors.push('Disallowed <script> tag detected');
  if (/<foreignObject\b/i.test(trimmed)) errors.push('Disallowed <foreignObject> tag detected');
  if (/\son[a-z]+\s*=/i.test(trimmed)) errors.push('Disallowed inline event handler detected');
  if (/(?:href|xlink:href|src)\s*=\s*["']\s*https?:\/\//i.test(trimmed)) {
    errors.push('Disallowed external URL in href/src attribute');
  }
  if (/url\(\s*["']?\s*https?:\/\//i.test(trimmed)) {
    errors.push('Disallowed external URL inside CSS url()');
  }
  if (/@import\s+(?:url\(\s*)?["']?\s*https?:\/\//i.test(trimmed)) {
    errors.push('Disallowed external URL inside CSS @import');
  }
  if (!trimmed.includes('data:font/woff2;base64,')) {
    errors.push('Missing embedded base64 WOFF2 JetBrains Mono font');
  }
  if (!trimmed.includes('prefers-reduced-motion')) {
    errors.push('Missing prefers-reduced-motion accessibility rule');
  }
  if (/\b(?:x|y|x1|y1|x2|y2|cx|cy|width|height|rx|ry|viewBox)\s*=\s*["'][^"']*(?:NaN|Infinity)/i.test(trimmed)) {
    errors.push('Invalid NaN or Infinity numeric attribute detected');
  }

  // Strip comments and <style> contents before XML tag & attribute validation
  const stripped = trimmed
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>');

  // Quote-aware scanner for XML tag balance and malformed attribute values (& or <)
  const badEntityRe = /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/;
  const stack = [];
  let i = 0;
  while (i < stripped.length) {
    const lt = stripped.indexOf('<', i);
    const textEnd = lt === -1 ? stripped.length : lt;
    const textChunk = stripped.slice(i, textEnd);
    if (badEntityRe.test(textChunk)) {
      errors.push('Unescaped ampersand in text node');
      break;
    }
    if (lt === -1) break;

    // Scan tag until unquoted '>'
    let j = lt + 1;
    let quote = null;
    while (j < stripped.length) {
      const ch = stripped[j];
      if (quote) {
        if (ch === quote) quote = null;
        else if (ch === '<') {
          errors.push('Unescaped "<" inside XML attribute value');
          break;
        }
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j++;
    }
    if (errors.length > 0) break;
    if (j >= stripped.length || stripped[j] !== '>') {
      errors.push('Unterminated XML tag');
      break;
    }

    const token = stripped.slice(lt, j + 1);
    const attrRegex = /[\w:-]+\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(token)) !== null) {
      const val = attrMatch[1] ?? attrMatch[2] ?? '';
      if (badEntityRe.test(val)) {
        errors.push('Unescaped ampersand inside XML attribute value');
        break;
      }
      if (val.includes('<')) {
        errors.push('Unescaped "<" inside XML attribute value');
        break;
      }
    }
    if (errors.length > 0) break;

    const nameMatch = /^<\/?([a-zA-Z][\w:-]*)/.exec(token);
    if (!nameMatch) {
      errors.push('Malformed XML tag name');
      break;
    }
    const tag = nameMatch[1];
    if (!token.endsWith('/>')) {
      if (token.startsWith('</')) {
        const top = stack.pop();
        if (top !== tag) {
          errors.push(`Mismatched closing tag </${tag}> (expected </${top ?? 'none'}>)`);
          break;
        }
      } else {
        stack.push(tag);
      }
    }
    i = j + 1;
  }
  if (errors.length === 0 && stack.length > 0) {
    errors.push(`Unclosed XML tags: ${stack.join(', ')}`);
  }

  return { valid: errors.length === 0, errors };
}

export function renderIconSvg(icon, { x = 0, y = 0, size = 24, color = 'currentColor' }) {
  const scale = size / 24;
  if (icon.stroke) {
    const strokePaths = (icon.paths || []).map(
      (d) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
    );
    return `<g transform="translate(${x} ${y}) scale(${scale.toFixed(4)})">${strokePaths.join('')}</g>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
}
