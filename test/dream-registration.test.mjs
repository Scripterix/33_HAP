import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { registerDream } from '../src/lib/dream-registration.mjs';
import { writer } from '../src/cli.mjs';

const validDream = '# Sen przygotowany wcześniej\n\n' + 'Treść snu Iskry. '.repeat(12);

async function createProject(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hap-dream-registration-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'sny-iskry'), { recursive: true });
  await mkdir(path.join(root, 'data'), { recursive: true });
  await mkdir(path.join(root, 'config'), { recursive: true });
  await writeFile(path.join(root, 'data', 'materials.json'), JSON.stringify({ schemaVersion: 1, materials: [] }));
  await writeFile(path.join(root, 'config', 'writer.md'), 'Instrukcje testowe');
  return root;
}

test('rejestruje istniejący sen z ID i slugiem zgodnym z nazwą kolekcji Astro', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'sen-z-chatgpt.md'), validDream);

  const result = await registerDream(root, 'sen-z-chatgpt.md');

  assert.equal(result.created, true);
  assert.equal(result.material.materialType, 'dream');
  assert.equal(result.material.slug, 'sen-z-chatgpt');
  assert.match(result.material.materialId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.deepEqual(Object.keys(result.material).sort(), ['materialId', 'materialType', 'slug']);
  await assert.rejects(readdir(path.join(root, 'data', 'generation')), { code: 'ENOENT' });
});

test('ponowny import jest idempotentny i zachowuje istniejący UUID', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'sen-z-chatgpt.md'), validDream);

  const first = await registerDream(root, 'sen-z-chatgpt.md');
  const second = await registerDream(root, 'sen-z-chatgpt.md');
  const registry = JSON.parse(await readFile(path.join(root, 'data', 'materials.json'), 'utf8'));

  assert.equal(first.material.materialId, second.material.materialId);
  assert.equal(second.created, false);
  assert.equal(registry.materials.length, 1);
});

test('zgłasza brak pliku i nie zmienia rejestru', async t => {
  const root = await createProject(t);

  await assert.rejects(registerDream(root, 'brak.md'), /Nie znaleziono snu/);
  const registry = JSON.parse(await readFile(path.join(root, 'data', 'materials.json'), 'utf8'));
  assert.deepEqual(registry.materials, []);
});

test('Writer odrzuca niezarejestrowany sen przed wywołaniem API', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'niezarejestrowany.md'), validDream);
  let apiCalled = false;

  await assert.rejects(
    writer('niezarejestrowany.md', { projectRoot: root, generateFn: async () => { apiCalled = true; } }),
    /npm run dream:register -- niezarejestrowany\.md/
  );
  assert.equal(apiCalled, false);
});

test('Writer blokuje duplikat przed API i nie zmienia danych', async t => {
  const root = await createProject(t);
  const dreamId = '11111111-1111-4111-8111-111111111111';
  const ideaId = '22222222-2222-4222-8222-222222222222';
  await writeFile(path.join(root, 'sny-iskry', 'sen-z-pomyslem.md'), validDream);
  const registry = { schemaVersion: 1, materials: [
    { materialId: dreamId, materialType: 'dream', slug: 'sen-z-pomyslem' },
    { materialId: ideaId, materialType: 'idea', slug: 'istniejacy-pomysl', sourceMaterialId: dreamId }
  ] };
  const registryPath = path.join(root, 'data', 'materials.json');
  await writeFile(registryPath, JSON.stringify(registry));
  const beforeRegistry = await readFile(registryPath, 'utf8');
  let apiCalled = false;

  for (let attempt = 0; attempt < 2; attempt++) {
    await assert.rejects(
      writer('sen-z-pomyslem.md', { projectRoot: root, generateFn: async () => { apiCalled = true; } }),
      /istniej.*pomysl/
    );
  }

  assert.equal(apiCalled, false);
  assert.equal(await readFile(registryPath, 'utf8'), beforeRegistry);
  assert.deepEqual(await readdir(path.join(root, 'automatyzacje-md')).catch(error => error.code), 'ENOENT');
  assert.deepEqual(await readdir(path.join(root, 'data')), ['materials.json']);
});

test('Writer generuje i rejestruje pomysł, gdy sen nie ma jeszcze pomysłu', async t => {
  const root = await createProject(t);
  const dreamId = '11111111-1111-4111-8111-111111111111';
  await writeFile(path.join(root, 'sny-iskry', 'sen-bez-pomyslu.md'), validDream);
  await writeFile(path.join(root, 'data', 'materials.json'), JSON.stringify({ schemaVersion: 1, materials: [
    { materialId: dreamId, materialType: 'dream', slug: 'sen-bez-pomyslu' }
  ] }));
  let apiCalls = 0;

  await writer('sen-bez-pomyslu.md', {
    projectRoot: root,
    generateFn: async () => {
      apiCalls++;
      return { text: 'Wygenerowany pomysł.', model: 'test-model', usage: { inputTokens: 1, outputTokens: 1 } };
    }
  });

  assert.equal(apiCalls, 1);
  assert.deepEqual((await readdir(path.join(root, 'automatyzacje-md'))).filter(file => file.endsWith('.md')), ['sen-bez-pomyslu-automatyzacja.md']);
  const savedRegistry = JSON.parse(await readFile(path.join(root, 'data', 'materials.json'), 'utf8'));
  const idea = savedRegistry.materials.find(material => material.materialType === 'idea');
  assert.equal(idea.sourceMaterialId, dreamId);
  assert.equal(idea.slug, 'sen-bez-pomyslu-automatyzacja');
});

test('odrzuca zbyt krótki plik Markdown', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'krotki.md'), '# Krótki sen');

  await assert.rejects(registerDream(root, 'krotki.md'), /Podejrzanie krótki sen/);
});
