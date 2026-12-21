import { escapeXml } from './svg.mjs';

function picture(name, alt, width) {
  const safeAlt = escapeXml(alt);
  return [
    `<picture>`,
    `<source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg" />`,
    `<source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg" />`,
    `<img src="./profile/cards/${name}-light.svg" alt="${safeAlt}" width="${width}" />`,
    `</picture>`,
  ].join('');
}

function linkedPicture(url, name, alt, width) {
  const safeUrl = escapeXml(url);
  return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${picture(name, alt, width)}</a>`;
}

export function generateReadme(config) {
  const shortName = config.shortName || config.username || 'Profile';
  const role = config.role ? ` — ${config.role}` : '';
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectRow1 = projects
    .slice(0, 2)
    .map((p, i) => linkedPicture(p.url, `project-${i + 1}`, `${p.name} — ${p.description}`, '49%'))
    .join('&nbsp;');

  const projectRow2 = projects
    .slice(2, 4)
    .map((p, i) => linkedPicture(p.url, `project-${i + 3}`, `${p.name} — ${p.description}`, '49%'))
    .join('&nbsp;');

  const linkRow = links
    .map((l, i) => linkedPicture(l.url, `link-${i + 1}`, `${l.name}${l.handle ? ` (${l.handle})` : ''}`, '23%'))
    .join('&nbsp;');

  const blocks = [
    `<p align="center">${picture('header', `${shortName}${role}`, '100%')}</p>`,
    `<p align="center">${picture('about', 'My Filmlist', '100%')}</p>`,
    `<p align="center">${picture('stack', 'Tech Stack', '100%')}</p>`,
    `<p align="center">${picture('stats', 'GitHub Stats', '49%')}&nbsp;${picture('languages', 'Top Languages', '49%')}</p>`,
    `<p align="center">${picture('streak', 'GitHub Contribution Graph and Streak', '100%')}</p>`,
    `<p align="center">${picture('projects-header', 'Selected Projects', '100%')}</p>`,
    projectRow1 ? `<p align="center">${projectRow1}</p>` : '',
    projectRow2 ? `<p align="center">${projectRow2}</p>` : '',
    linkRow ? `<p align="center">${linkRow}</p>` : '',
    `<p align="center">${picture('footer', 'git push origin main — Everything up-to-date', '100%')}</p>`,
  ].filter(Boolean);

  return `${blocks.join('\n\n')}\n`;
}
