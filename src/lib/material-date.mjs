const FRONTMATTER = /^---\s*\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u;
const DATE_FIELD = /^publishedAt\s*:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/mu;

export function validPublishedAt(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? value : '';
}

export function publishedAtFromMarkdown(markdown = '') {
  const frontmatter = markdown.match(FRONTMATTER)?.[1];
  return frontmatter?.match(DATE_FIELD)?.[1] || '';
}

export function materialDate(entry, fallbackEntry) {
  return validPublishedAt(entry?.data?.publishedAt)
    || validPublishedAt(fallbackEntry?.data?.publishedAt);
}

export function formatMaterialDate(value) {
  const valid = validPublishedAt(value);
  if (!valid) return '';
  return new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(`${valid}T00:00:00Z`));
}
