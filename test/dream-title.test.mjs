import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cleanDreamTitle, extractDreamTitle } from '../src/lib/dream-title.mjs';
import cleanDreamTitlePlugin from '../src/lib/remark-clean-dream-title.mjs';

const root = path.resolve('sny-iskry');

test('odczytuje tytuły z frontmatter, różnych poziomów nagłówków i pogrubionego wiersza', () => {
  assert.equal(extractDreamTitle('---\ntitle: "Sen Iskry: Zażółć, proszę!"\n---\n\nTreść'), 'Zażółć, proszę!');
  assert.equal(extractDreamTitle('## Sen Iskry: Lewa ręka walca\n\nTreść'), 'Lewa ręka walca');
  assert.equal(extractDreamTitle('### Sen Iskry: Hotel, który wypłynął\n\nTreść'), 'Hotel, który wypłynął');
  assert.equal(extractDreamTitle('**Sen Iskry: Próba błękitu**\n\nTreść'), 'Próba błękitu');
  assert.equal(cleanDreamTitle(' Sen Iskry: Nić przyczyny '), 'Nić przyczyny');
  assert.equal(extractDreamTitle('Treść bez tytułu'), null);
});

test('usuwa prefiks tylko z renderowanego nagłówka lub pogrubionego tytułu', () => {
  const headingText = { type: 'text', value: 'Sen Iskry: Lewa ręka walca' };
  const replacements = [];
  const plugin = cleanDreamTitlePlugin();
  plugin.heading({ children: [headingText] }, { replaceNode: (...args) => replacements.push(args) });
  assert.equal(replacements[0][1].value, 'Lewa ręka walca');

  const boldText = { type: 'text', value: 'Sen Iskry: Próba błękitu' };
  cleanDreamTitlePlugin().paragraph({ children: [{ type: 'strong', children: [boldText] }] }, { replaceNode: (...args) => replacements.push(args) });
  assert.equal(replacements[1][1].value, 'Próba błękitu');

  const laterHeading = { type: 'text', value: 'Sen Iskry: cytat w dalszej części' };
  plugin.heading({ children: [laterHeading] }, { replaceNode: (...args) => replacements.push(args) });
  assert.equal(replacements.length, 2, 'późniejszy śródtytuł nie jest zmieniany');
});

test('wszystkie sny mają jednoznaczny tytuł, a zapisane sny zachowują tytuły DOT-a', async () => {
  const files = (await readdir(root)).filter(name => name.endsWith('.md')).sort();
  assert.ok(files.length > 0, 'Brak plików snów do sprawdzenia.');
  const titles = new Map();
  for (const file of files) {
    const body = await readFile(path.join(root, file), 'utf8');
    const title = extractDreamTitle(body);
    assert.ok(title, `Brak jednoznacznego tytułu: ${file}`);
    assert.ok(!/^Sen Iskry\s*:/i.test(title), `Prefiks pozostał w tytule: ${file}`);
    titles.set(file, title);
  }
  for (const [file, expected] of Object.entries({
    'kieszen-na-decyzje.md': 'Kieszeń na decyzję',
    'lewa-reka-walca.md': 'Lewa ręka walca',
    'mapa-z-wasow.md': 'Mapa z wąsów',
    'margines-dla-doroslych.md': 'Margines dla dorosłych',
    'po-drugiej-stronie-zdjecia.md': 'Po drugiej stronie zdjęcia',
    'proba-blekitu.md': 'Próba błękitu',
    'warstwy-ciszy.md': 'Warstwy ciszy',
    'miejsce-po-gruszy.md': 'Miejsce po gruszy',
    'ladunek-burzowy.md': 'Ładunek burzowy',
    'kino-pod-fala.md': 'Kino pod falą',
    'pierwszy-obrot.md': 'Pierwszy obrót',
    'zmierzch-w-paski.md': 'Zmierzch w paski',
    'schody-na-spacerze.md': 'Schody na spacerze',
    'stol-bez-konca.md': 'Stół bez końca',
    'lodowisko-na-scianie.md': 'Lodowisko na ścianie',
    'druga-strona-skaly.md': 'Druga strona skały',
    'niebo-pod-chodnikiem.md': 'Niebo pod chodnikiem',
    'ostatnia-soczewka.md': 'Ostatnia soczewka'
  })) assert.equal(titles.get(file), expected, file);
});
