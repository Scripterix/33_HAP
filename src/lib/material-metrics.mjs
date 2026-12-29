export function plainText(markdown = '') {
  return markdown
    .replace(/^---[\s\S]*?---\s*/u, '')
    .replace(/<!--([\s\S]*?)-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[-*>]\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function leadParagraph(markdown = '') {
  const paragraph = markdown
    .split(/\n\s*\n/)
    .map(part => part.trim())
    .find(part => part && !part.startsWith('#') && !part.startsWith('-') && !part.startsWith('>') && !part.startsWith('<!--'));
  return plainText(paragraph || markdown);
}

export function cardExcerpt(markdown = '', { openingTitle = '' } = {}) {
  const paragraphs = markdown
    .split(/\n\s*\n/)
    .map(part => part.trim())
    .filter(part => part
      && !part.startsWith('---')
      && !part.startsWith('#')
      && !part.startsWith('-')
      && !part.startsWith('>')
      && !part.startsWith('<!--'));
  const selected = [];
  let length = 0;
  for (const paragraph of paragraphs) {
    const text = plainText(paragraph);
    if (!text) continue;
    const displayedText = text.replace(/^Sen Iskry:\s*/iu, '').trim();
    if (openingTitle && displayedText === openingTitle.trim()) continue;
    selected.push(text);
    length += text.length;
    if (length >= 420 || selected.length >= 8) break;
  }
  return selected.join(' ') || plainText(markdown);
}

export function ideaSubtitle(markdown = '', sourceTitle = '') {
  const frontmatter = markdown.match(/^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u);
  const body = frontmatter ? markdown.slice(frontmatter[0].length) : markdown;
  const declared = frontmatter?.[1].match(/^subtitle\s*:\s*["']?(.*?)["']?\s*$/mu)?.[1]?.trim();
  const heading = body.match(/^#\s+(.+?)\s*#*\s*$/mu)?.[1]?.trim();
  const subtitle = declared || heading || '';
  if (!subtitle) return '';
  const prefix = sourceTitle ? `${sourceTitle.trim()}:` : '';
  return (prefix && subtitle.startsWith(prefix) ? subtitle.slice(prefix.length) : subtitle).trim();
}

export function readingMetrics(markdown = '') {
  const text = plainText(markdown);
  const words = text ? text.split(/\s+/u).length : 0;
  return { words, readingMinutes: Math.max(1, Math.ceil(words / 220)) };
}
