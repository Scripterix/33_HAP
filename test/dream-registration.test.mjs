import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { registerDream } from '../src/lib/dream-registration.mjs';
import { parseDreamRegisterArgs, writer } from '../src/cli.mjs';

const validDream = '# Sen przygotowany wcześniej\n\n' + 'Treść snu Iskry. '.repeat(12);
const externalId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

async function createProject(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'hap-dream-registration-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'sny-iskry'), { recursive: true });
  await mkdir(path.join(root, 'data'), { recursive: true });
  await writeFile(path.join(root, 'data', 'materials.json'), JSON.stringify({ schemaVersion: 1, materials: [] }));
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

test('rejestruje zewnętrzny materialId, gdy jest podany', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'sen-z-dot.md'), validDream);

  const result = await registerDream(root, 'sen-z-dot.md', { materialId: externalId });

  assert.equal(result.material.materialId, externalId);
  assert.equal(result.created, true);
});

test('CLI przyjmuje zewnętrzny UUID w obu czytelnych formach', () => {
  assert.deepEqual(parseDreamRegisterArgs(['sen.md', '--material-id', externalId]), {
    filename: 'sen.md', materialId: externalId
  });
  assert.deepEqual(parseDreamRegisterArgs(['sen.md', `--material-id=${externalId}`]), {
    filename: 'sen.md', materialId: externalId
  });
});

test('CLI zachowuje rejestrację bez zewnętrznego UUID i odrzuca błędne opcje', () => {
  assert.deepEqual(parseDreamRegisterArgs(['sen.md']), { filename: 'sen.md', materialId: undefined });
  assert.throws(() => parseDreamRegisterArgs(['sen.md', '--unknown']), /Nieznana opcja/);
  assert.throws(() => parseDreamRegisterArgs(['sen.md', '--material-id']), /wymaga jednego UUID/);
  assert.throws(() => parseDreamRegisterArgs(['sen.md', '--material-id=a', '--material-id=b']), /może wystąpić tylko raz/);
  assert.throws(() => parseDreamRegisterArgs(['../sen.md']), /Podaj nazwę pliku/);
});

test('odrzuca zajęty zewnętrzny UUID i nie tworzy wpisu ani pliku', async t => {
  const root = await createProject(t);
  const otherId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  await writeFile(path.join(root, 'sny-iskry', 'nowy.md'), validDream);
  await writeFile(path.join(root, 'data', 'materials.json'), JSON.stringify({
    schemaVersion: 1,
    materials: [
      { materialId: otherId, materialType: 'dream', slug: 'inny-sen' },
      { materialId: externalId, materialType: 'dream', slug: 'sen-zarejestrowany' }
    ]
  }));

  await assert.rejects(registerDream(root, 'nowy.md', { materialId: externalId }), /jest już używany/);
  const registry = JSON.parse(await readFile(path.join(root, 'data', 'materials.json'), 'utf8'));
  assert.equal(registry.materials.length, 2);
});

test('konflikt sluga przy imporcie wycofuje nowy plik i zachowuje istniejące ID', async t => {
  const root = await createProject(t);
  const existingId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  await writeFile(path.join(root, 'data', 'materials.json'), JSON.stringify({
    schemaVersion: 1,
    materials: [{ materialId: existingId, materialType: 'dream', slug: 'ten-sam-slug' }]
  }));

  await assert.rejects(registerDream(root, 'ten-sam-slug.md', {
    materialId: externalId,
    content: validDream
  }), /Konflikt materialId/);
  await assert.rejects(readFile(path.join(root, 'sny-iskry', 'ten-sam-slug.md')), { code: 'ENOENT' });
  const registry = JSON.parse(await readFile(path.join(root, 'data', 'materials.json'), 'utf8'));
  assert.equal(registry.materials[0].materialId, existingId);
});

test('nie przyjmuje niepoprawnego zewnętrznego UUID', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'sen.md'), validDream);

  await assert.rejects(registerDream(root, 'sen.md', { materialId: 'nie-uuid' }), /Niepoprawny zewnętrzny materialId/);
  const registry = JSON.parse(await readFile(path.join(root, 'data', 'materials.json'), 'utf8'));
  assert.deepEqual(registry.materials, []);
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

test('odrzuca zbyt krótki plik Markdown', async t => {
  const root = await createProject(t);
  await writeFile(path.join(root, 'sny-iskry', 'krotki.md'), '# Krótki sen');

  await assert.rejects(registerDream(root, 'krotki.md'), /Podejrzanie krótki sen/);
});
