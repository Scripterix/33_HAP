import test from 'node:test';
import assert from 'node:assert/strict';
import { cardExcerpt, ideaSubtitle } from '../src/lib/material-metrics.mjs';

test('dream cards skip the standalone opening title without changing the source text', () => {
  const markdown = '**Sen Iskry: Ostatnia soczewka**\n\nPoziomica potoczyła się po parapecie.';
  assert.equal(cardExcerpt(markdown, { openingTitle: 'Ostatnia soczewka' }), 'Poziomica potoczyła się po parapecie.');
});

test('card excerpts keep the opening paragraph when it is not the supplied title', () => {
  const markdown = '**Sen Iskry: Ostatnia soczewka**\n\nPoziomica potoczyła się po parapecie.';
  assert.equal(cardExcerpt(markdown), 'Sen Iskry: Ostatnia soczewka Poziomica potoczyła się po parapecie.');
});

test('idea subtitles come from frontmatter or the opening heading and drop a repeated dream title', () => {
  assert.equal(ideaSubtitle('# Druga strona skały: wiadomości, których nie da się przewinąć', 'Druga strona skały'), 'wiadomości, których nie da się przewinąć');
  assert.equal(ideaSubtitle('---\nsubtitle: "Krótki deck"\n---\n\nTreść', 'Sen'), 'Krótki deck');
  assert.equal(ideaSubtitle('Bez nagłówka\n\nAkapit.', 'Sen'), '');
});
