import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMaterialDate, materialDate, publishedAtFromMarkdown, validPublishedAt } from '../src/lib/material-date.mjs';

test('validates a real ISO date and rejects malformed dates', () => {
  assert.equal(validPublishedAt('2026-12-28'), '2026-12-28');
  assert.equal(validPublishedAt('2026-02-30'), '');
  assert.equal(validPublishedAt('28.12.2026'), '');
});

test('reads dates from Markdown frontmatter and uses the source dream as fallback', () => {
  assert.equal(publishedAtFromMarkdown('---\npublishedAt: "2026-12-28"\n---\n\nTreść'), '2026-12-28');
  assert.equal(materialDate({ data: {} }, { data: { publishedAt: '2026-12-27' } }), '2026-12-27');
  assert.equal(materialDate({ data: { publishedAt: '2026-12-28' } }, { data: { publishedAt: '2026-12-27' } }), '2026-12-28');
});

test('formats valid dates for Polish UI', () => {
  assert.equal(formatMaterialDate('2026-12-28'), '28 gru 2026');
  assert.equal(formatMaterialDate(''), '');
});
