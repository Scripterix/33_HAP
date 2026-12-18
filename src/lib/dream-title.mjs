const FRONTMATTER = /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
const TITLE_FIELD = /^title\s*:\s*(.*?)\s*$/m;

function unquote(value) {
  const text = value.trim();
  if (text.startsWith('"') && text.endsWith('"')) {
    try { return JSON.parse(text); } catch { return text.slice(1, -1); }
  }
  if (text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1).replaceAll("''", "'");
  return text;
}

export function cleanDreamTitle(value) {
  return String(value || '').trim().replace(/^Sen Iskry\s*:\s*/i, '').trim();
}

/** Resolve a dream's authored title without guessing from its route slug. */
export function extractDreamTitle(markdown) {
  const source = String(markdown || '').replace(/^\uFEFF/, '');
  const frontmatter = source.match(FRONTMATTER);
  if (frontmatter) {
    const match = frontmatter[1].match(TITLE_FIELD);
    const title = match && cleanDreamTitle(unquote(match[1]));
    if (title) return title;
  }

  const body = frontmatter ? source.slice(frontmatter[0].length) : source;
  for (const line of body.split(/\r?\n/)) {
    const heading = line.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const title = cleanDreamTitle(heading[1]);
      if (title) return title;
    }
    const bold = line.match(/^\s{0,3}\*\*(.+?)\*\*\s*$/);
    if (bold) {
      const title = cleanDreamTitle(bold[1]);
      if (title) return title;
    }
  }
  return null;
}

export function dreamTitle(entry) {
  return extractDreamTitle(entry?.body);
}
