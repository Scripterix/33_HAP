import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { importDreamArchive, planDreamImport, readDreamArchiveSnapshot } from '../src/lib/dream-importer.mjs';

const sourceId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const otherId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const localId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const validDream = '# Test dream\n\n' + 'Long source text that must be preserved exactly. '.repeat(5);
const commitSha = 'a'.repeat(40);

async function createRoot(t, materials = []) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hap-dream-import-target-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'sny-iskry'), { recursive: true });
  await mkdir(path.join(root, 'data'), { recursive: true });
  await writeFile(path.join(root, 'data', 'materials.json'), `${JSON.stringify({ schemaVersion: 1, materials }, null, 2)}\n`);
  return root;
}

async function createArchive(t, entries) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hap-dream-import-source-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'sny-iskry'), { recursive: true });
  await mkdir(path.join(root, 'data'), { recursive: true });
  const materials = entries.map(({ filename, materialId }) => ({
    materialId, materialType: 'dream', slug: path.basename(filename, '.md')
  }));
  await writeFile(path.join(root, 'data', 'materials.json'), `${JSON.stringify({ schemaVersion: 1, materials }, null, 2)}\n`);
  for (const entry of entries) await writeFile(path.join(root, 'sny-iskry', entry.filename), entry.content ?? validDream);
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['config', 'user.name', 'HAP tests'], { cwd: root });
  execFileSync('git', ['config', 'user.email', 'hap-tests@example.invalid'], { cwd: root });
  execFileSync('git', ['add', '--', 'data/materials.json', 'sny-iskry'], { cwd: root });
  execFileSync('git', ['commit', '-q', '-m', 'archive snapshot'], { cwd: root });
  return root;
}

test('czyta Markdown i materials.json z jednego niezmiennego commita', async t => {
  const source = await createArchive(t, [{ filename: 'nowy-sen.md', materialId: sourceId, content: validDream }]);
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: source, encoding: 'utf8' }).trim();
  await writeFile(path.join(source, 'sny-iskry', 'nowy-sen.md'), 'zmiana poza commitem');
  await writeFile(path.join(source, 'data', 'materials.json'), JSON.stringify({ schemaVersion: 1, materials: [] }));

  const snapshot = readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' });

  assert.equal(snapshot.sourceCommit, sha);
  assert.equal(snapshot.registry.materials[0].materialId, sourceId);
  assert.equal(snapshot.dreams.get('nowy-sen.md'), validDream);
});

test('dry-run pokazuje nowy UUID bez zmiany plików ani rejestru', async t => {
  const source = await createArchive(t, [{ filename: 'nowy-sen.md', materialId: sourceId }]);
  const target = await createRoot(t);
  const before = await readFile(path.join(target, 'data', 'materials.json'), 'utf8');

  const report = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: true });

  assert.equal(report.dryRun, true);
  assert.equal(report.applied, false);
  assert.equal(report.sourceCommit.length, 40);
  assert.equal(report.items[0].status, 'ready');
  await assert.rejects(readFile(path.join(target, 'sny-iskry', 'nowy-sen.md')), { code: 'ENOENT' });
  assert.equal(await readFile(path.join(target, 'data', 'materials.json'), 'utf8'), before);
});

test('import zachowuje UUID DOT-a i ponowne uruchomienie jest idempotentne', async t => {
  const source = await createArchive(t, [{ filename: 'nowy-sen.md', materialId: sourceId, content: validDream }]);
  const target = await createRoot(t);

  const first = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false });
  const second = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false });
  const registry = JSON.parse(await readFile(path.join(target, 'data', 'materials.json'), 'utf8'));

  assert.equal(first.items[0].status, 'imported');
  assert.equal(second.items[0].status, 'skipped');
  assert.equal(registry.materials[0].materialId, sourceId);
  assert.equal(await readFile(path.join(target, 'sny-iskry', 'nowy-sen.md'), 'utf8'), validDream);
  assert.equal(registry.materials.length, 1);
});

test('zachowuje lokalną Nić przyczyny przy konflikcie sluga, UUID i treści', async t => {
  const filename = 'nic-przyczyny.md';
  const archiveContent = validDream;
  const productionContent = `${validDream}\nlokalna edycja zachowana`;
  const source = await createArchive(t, [{ filename, materialId: '4d5fe2ed-f2bd-559f-9c10-6897f3f4a73e', content: archiveContent }]);
  const target = await createRoot(t, [{ materialId: '14603461-f12d-45c4-92a0-7c2c2e265db3', materialType: 'dream', slug: 'nic-przyczyny' }]);
  await writeFile(path.join(target, 'sny-iskry', filename), productionContent);

  const snapshot = readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' });
  const report = await planDreamImport({ projectRoot: target, snapshot });

  assert.equal(report.items[0].status, 'conflict');
  assert.match(report.items[0].reason, /innym UUID/);
  assert.match(report.items[0].reason, /treść także się różni/);
  assert.equal(report.items[0].productionMaterialId, '14603461-f12d-45c4-92a0-7c2c2e265db3');
  assert.equal(await readFile(path.join(target, 'sny-iskry', filename), 'utf8'), productionContent);
});

test('zgłasza UUID źródłowy przypisany w produkcji do innego sluga', async t => {
  const source = await createArchive(t, [{ filename: 'nowy-sen.md', materialId: sourceId }]);
  const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug: 'inny-sen' }]);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].status, 'conflict');
  assert.match(report.items[0].reason, /już przypisany do dream\/inny-sen/);
});

test('zgłasza slug zajęty przez inny typ materiału', async t => {
  const source = await createArchive(t, [{ filename: 'nowy-sen.md', materialId: sourceId }]);
  const target = await createRoot(t, [
    { materialId: otherId, materialType: 'dream', slug: 'sen-zrodlowy' },
    { materialId: localId, materialType: 'idea', slug: 'nowy-sen', sourceMaterialId: otherId }
  ]);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].status, 'conflict');
  assert.match(report.items[0].reason, /Slug istnieje w rejestrze jako idea/);
});

test('zgłasza identyczną treść pod inną nazwą', async t => {
  const source = await createArchive(t, [{ filename: 'nowy-sen.md', materialId: sourceId }]);
  const target = await createRoot(t, [{ materialId: otherId, materialType: 'dream', slug: 'stary-sen' }]);
  await writeFile(path.join(target, 'sny-iskry', 'stary-sen.md'), validDream);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].status, 'skipped');
  assert.equal(report.items[0].classification, 'ALIAS');
  assert.equal(report.items[0].targetMaterialId, otherId);
});

test('traktuje różne metadane jako konflikt wymagający przeglądu, nie nadpisuje ich', async t => {
  const body = 'A stable literary passage. '.repeat(8);
  const sourceText = `---\ntitle: Source title\n---\n\n${body}`;
  const targetText = `---\ntitle: Local title\n---\n\n${body}`;
  const source = await createArchive(t, [{ filename: 'ten-sam-sen.md', materialId: sourceId, content: sourceText }]);
  const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug: 'ten-sam-sen' }]);
  await writeFile(path.join(target, 'sny-iskry', 'ten-sam-sen.md'), targetText);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].classification, 'IDENTITY_CONFLICT');
  assert.match(report.items[0].reason, /metadane Markdown różnią się/);
  assert.equal(await readFile(path.join(target, 'sny-iskry', 'ten-sam-sen.md'), 'utf8'), targetText);
});

test('rozpoznaje wyłącznie zatwierdzone redakcyjne warianty nagłówka, pustych linii i tytułu sekcji', async t => {
  const prose = 'The same literary text remains unchanged. '.repeat(5);
  const sourceText = `# Sen Iskry: Tytuł\n\n\n${prose}\n\n**Zajezdnia Pogód Odroczonych**\n\n${prose}`;
  const targetText = `# Tytuł\n\n${prose}\n\n## Zajezdnia Pogód Odroczonych\n\n${prose}`;
  const source = await createArchive(t, [{ filename: 'redakcyjny.md', materialId: sourceId, content: sourceText }]);
  const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug: 'redakcyjny' }]);
  await writeFile(path.join(target, 'sny-iskry', 'redakcyjny.md'), targetText);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].classification, 'EQUIVALENT');
  assert.equal(report.items[0].equivalenceKind, 'editorial');
  assert.deepEqual(new Set(report.items[0].editorialDifferences), new Set([
    'prefix „Sen Iskry:” w głównym nagłówku',
    'nadmiarowe kolejne puste linie',
    'pogrubiony tytuł sekcji ↔ nagłówek H2'
  ]));
  assert.notEqual(report.items[0].sourceRawHash, report.items[0].targetRawHash);
  assert.equal(report.items[0].sourceEditorialHash, report.items[0].targetEditorialHash);
  assert.equal(await readFile(path.join(target, 'sny-iskry', 'redakcyjny.md'), 'utf8'), targetText);
});

test('normalizacja redakcyjna nie ukrywa zmian interpunkcji, tytułu ani struktury akapitów', async t => {
  const base = `# Sen Iskry: Tytuł\n\nA complete paragraph with punctuation.\n\n${validDream}`;
  const variants = [
    base.replace('punctuation.', 'punctuation,'),
    base.replace('# Sen Iskry: Tytuł', '# Sen Iskry: Inny tytuł'),
    base.replace('paragraph with punctuation.\n\n', 'paragraph with punctuation.\n')
  ];
  for (const [index, changed] of variants.entries()) {
    const source = await createArchive(t, [{ filename: `roznica-${index}.md`, materialId: sourceId, content: base }]);
    const slug = `roznica-${index}`;
    const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug }]);
    await writeFile(path.join(target, 'sny-iskry', `${slug}.md`), changed);

    const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

    assert.equal(report.items[0].classification, 'CONTENT_CONFLICT', `variant ${index}`);
  }
});

test('nie normalizuje pustych linii ani treści wewnątrz fenced code blocks', async t => {
  const base = `# Sen Iskry: Tytuł\n\n${validDream}\n\n\n\`\`\`text\nlinia 1\n\nlinia 2\n\`\`\``;
  const changed = base.replace('linia 1\n\nlinia 2', 'linia 1\nlinia 2');
  const source = await createArchive(t, [{ filename: 'code.md', materialId: sourceId, content: base }]);
  const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug: 'code' }]);
  await writeFile(path.join(target, 'sny-iskry', 'code.md'), changed);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].classification, 'CONTENT_CONFLICT');
});

test('klasyfikuje rzeczywistą zmianę treści jako CONTENT_CONFLICT', async t => {
  const source = await createArchive(t, [{ filename: 'ten-sam-sen.md', materialId: sourceId }]);
  const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug: 'ten-sam-sen' }]);
  const localContent = `${validDream}\nNowy akapit literacki.`;
  await writeFile(path.join(target, 'sny-iskry', 'ten-sam-sen.md'), localContent);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].classification, 'CONTENT_CONFLICT');
  assert.equal(await readFile(path.join(target, 'sny-iskry', 'ten-sam-sen.md'), 'utf8'), localContent);
});

test('zapisuje mapowanie aliasu idempotentnie i zachowuje relacje pomysłów', async t => {
  const source = await createArchive(t, [{ filename: 'alias-snu.md', materialId: sourceId, content: validDream }]);
  const ideaId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const target = await createRoot(t, [
    { materialId: otherId, materialType: 'dream', slug: 'alias-snu' },
    { materialId: ideaId, materialType: 'idea', slug: 'powiazany-pomysl', sourceMaterialId: otherId }
  ]);
  await writeFile(path.join(target, 'sny-iskry', 'alias-snu.md'), validDream);

  const first = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false });
  const ledgerPath = path.join(target, 'data', 'registry', 'reconciliation.json');
  const ledgerFirst = await readFile(ledgerPath, 'utf8');
  const second = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false });
  const ledgerSecond = await readFile(ledgerPath, 'utf8');
  const registry = JSON.parse(await readFile(path.join(target, 'data', 'materials.json'), 'utf8'));

  assert.equal(first.items[0].status, 'mapped');
  assert.equal(second.items[0].status, 'mapped');
  assert.equal(JSON.parse(ledgerFirst).mappings.length, 1);
  assert.equal(ledgerSecond, ledgerFirst);
  assert.equal(registry.materials.find(item => item.materialId === ideaId).sourceMaterialId, otherId);
  assert.equal(registry.materials.length, 2);
});

test('tryb new-only importuje wyłącznie rekordy NEW bez zapisu aliasu', async t => {
  const source = await createArchive(t, [
    { filename: 'alias-snu.md', materialId: sourceId, content: validDream },
    { filename: 'nowy.md', materialId: otherId, content: `${validDream}\nNowy materiał.` }
  ]);
  const target = await createRoot(t, [{ materialId: localId, materialType: 'dream', slug: 'alias-snu' }]);
  await writeFile(path.join(target, 'sny-iskry', 'alias-snu.md'), validDream);

  const report = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false, newOnly: true });

  assert.equal(report.items.find(item => item.slug === 'alias-snu').classification, 'ALIAS');
  assert.equal(report.items.find(item => item.slug === 'alias-snu').status, 'skipped');
  assert.equal(report.items.find(item => item.slug === 'nowy').status, 'imported');
  await assert.rejects(readFile(path.join(target, 'data', 'registry', 'reconciliation.json')), { code: 'ENOENT' });
  assert.equal(JSON.parse(await readFile(path.join(target, 'data', 'materials.json'), 'utf8')).materials.length, 2);
});

test('konflikt pojedynczego materiału nie blokuje importu innych unikalnych rekordów', async t => {
  const source = await createArchive(t, [
    { filename: 'zablokowany.md', materialId: sourceId, content: validDream },
    { filename: 'nowy.md', materialId: otherId, content: `${validDream}\nNowy materiał.` }
  ]);
  const target = await createRoot(t, [{ materialId: sourceId, materialType: 'dream', slug: 'zablokowany' }]);
  await writeFile(path.join(target, 'sny-iskry', 'zablokowany.md'), `${validDream}\nLokalna zmiana.`);

  const report = await importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false });

  assert.equal(report.items.find(item => item.slug === 'zablokowany').classification, 'CONTENT_CONFLICT');
  assert.equal(report.items.find(item => item.slug === 'nowy').status, 'imported');
  assert.equal(JSON.parse(await readFile(path.join(target, 'data', 'materials.json'), 'utf8')).materials.length, 2);
});

test('niekompletny rejestr uzgodnień zatrzymuje operację przed zmianami', async t => {
  const source = await createArchive(t, [{ filename: 'nowy.md', materialId: sourceId }]);
  const target = await createRoot(t);
  await mkdir(path.join(target, 'data', 'registry'), { recursive: true });
  await writeFile(path.join(target, 'data', 'registry', 'reconciliation.json'), '{"schemaVersion":1,"mappings":"bad"}');
  const before = await readFile(path.join(target, 'data', 'materials.json'), 'utf8');

  await assert.rejects(importDreamArchive({ repositoryRoot: source, projectRoot: target, ref: 'HEAD', dryRun: false }), /niepoprawną strukturę/);

  assert.equal(await readFile(path.join(target, 'data', 'materials.json'), 'utf8'), before);
  await assert.rejects(readFile(path.join(target, 'sny-iskry', 'nowy.md')), { code: 'ENOENT' });
});

test('zgłasza brak rekordu źródłowego i nie importuje pliku', async t => {
  const source = await createArchive(t, []);
  await writeFile(path.join(source, 'sny-iskry', 'bez-rekordu.md'), validDream);
  execFileSync('git', ['add', '--', 'sny-iskry/bez-rekordu.md'], { cwd: source });
  execFileSync('git', ['commit', '-q', '-m', 'incomplete archive'], { cwd: source });
  const target = await createRoot(t);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].status, 'error');
  assert.match(report.items[0].reason, /Brak rekordu dream/);
  await assert.rejects(readFile(path.join(target, 'sny-iskry', 'bez-rekordu.md')), { code: 'ENOENT' });
});

test('nie importuje archiwum z niepoprawnym UUID', async t => {
  const source = await createArchive(t, [{ filename: 'niepoprawny.md', materialId: 'not-a-uuid' }]);
  const target = await createRoot(t);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items.some(item => item.status === 'ready'), false);
  assert.ok(report.items.some(item => item.status === 'error' && /Niepoprawny rejestr archiwalny/.test(item.reason)));
  await assert.rejects(readFile(path.join(target, 'sny-iskry', 'niepoprawny.md')), { code: 'ENOENT' });
});

test('niekompletny sen nie tworzy wpisu ani pliku', async t => {
  const source = await createArchive(t, [{ filename: 'krotki.md', materialId: sourceId, content: '# krótki' }]);
  const target = await createRoot(t);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items[0].status, 'error');
  assert.match(report.items[0].reason, /krótszy niż 100 znaków/);
  await assert.rejects(readFile(path.join(target, 'sny-iskry', 'krotki.md')), { code: 'ENOENT' });
});

test('zgłasza duplikat treści już w samym archiwum', async t => {
  const source = await createArchive(t, [
    { filename: 'pierwszy.md', materialId: sourceId, content: validDream },
    { filename: 'drugi.md', materialId: otherId, content: validDream }
  ]);
  const target = await createRoot(t);

  const report = await planDreamImport({ projectRoot: target, snapshot: readDreamArchiveSnapshot({ repositoryRoot: source, ref: 'HEAD' }) });

  assert.equal(report.items.length, 2);
  assert.ok(report.items.every(item => item.status === 'conflict'));
  assert.ok(report.items.every(item => item.duplicateFiles.length === 1));
});
