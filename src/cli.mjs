import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { generate } from './openai.mjs';
import { getModelPricing } from '../config/model-pricing.mjs';
import { findMaterial, findMaterialById, loadMaterialRegistry, saveMaterialRegistry } from './lib/material-registry.mjs';
import { createGenerationRun, loadAllGenerationSidecars, loadGenerationSidecar, saveGenerationSidecar } from './lib/generation-metadata.mjs';
import { registerDream as registerDreamMaterial, loadRegisteredDream } from './lib/dream-registration.mjs';
import { importDreamArchive, DEFAULT_SOURCE_REF } from './lib/dream-importer.mjs';
import { publishedAtFromMarkdown } from './lib/material-date.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dreams = path.join(root, 'sny-iskry');
const ideas = path.join(root, 'automatyzacje-md');
const safeName = name => /^[\p{L}\p{N}._-]+\.md$/u.test(name) && !name.startsWith('.') && name !== '..';
const slug = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55);
const date = () => new Date().toISOString().slice(0, 10);
async function saveNew(dir, basename, content) {
  await mkdir(dir, { recursive: true });
  for (let index = 0; index < 100; index++) {
    const suffix = index ? `-${index}` : '';
    const file = path.join(dir, `${basename}${suffix}.md`);
    try { await writeFile(file, content, { flag: 'wx' }); return file; }
    catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  throw new Error('Nie udało się znaleźć wolnej nazwy pliku');
}

async function recordGeneration({ root: projectRoot = root, filepath, materialType, sourceSlug = null, result, purpose, processVersion }) {
  const materialSlug = path.basename(filepath, '.md');
  const registry = await loadMaterialRegistry(projectRoot);
  let material = findMaterial(registry, materialType, materialSlug);

  if (!material) {
    material = { materialId: randomUUID(), materialType, slug: materialSlug };
    if (materialType === 'idea') {
      const source = findMaterial(registry, 'dream', sourceSlug);
      if (!source) throw new Error(`Brak materialId źródłowego snu: ${sourceSlug}.`);
      material.sourceMaterialId = source.materialId;
    }
    registry.materials.push(material);
    await saveMaterialRegistry(projectRoot, registry);
  }

  const configuredRate = getModelPricing(result.requestedModel || result.model);
  const usdPlnValue = process.env.USD_PLN_RATE ? Number(process.env.USD_PLN_RATE) : null;
  const run = createGenerationRun({
    purpose,
    model: result.model,
    requestedModel: result.requestedModel,
    reasoningEffort: result.reasoningEffort,
    usage: result.usage,
    rateSnapshot: configuredRate,
    usdPlnRate: Number.isFinite(usdPlnValue) && usdPlnValue > 0 ? usdPlnValue : null,
    processVersion,
    durationMs: result.durationMs,
    status: result.status
  });
  const sidecar = await loadGenerationSidecar(projectRoot, materialType, material.materialId) || {
    schemaVersion: 1,
    materialId: material.materialId,
    materialType,
    slug: materialSlug,
    runs: []
  };
  sidecar.slug = materialSlug;
  sidecar.runs.push(run);
  await saveGenerationSidecar(projectRoot, sidecar);
  return { materialId: material.materialId, run };
}

async function recordWithoutRiskingContent(options) {
  try {
    return await recordGeneration(options);
  } catch (error) {
    console.error(`UWAGA: treść została zapisana, ale zapis metadanych generowania nie powiódł się: ${error.message}`);
    process.exitCode = 1;
    return null;
  }
}
async function list() {
  for (const [name, dir] of [['Sny', dreams], ['Automatyzacje', ideas]]) {
    console.log(`\n${name}:`);
    for (const item of (await readdir(dir)).filter(x => x.endsWith('.md')).sort()) console.log(' -', item);
  }
}
async function check() {
  const files = (await readdir(dreams)).filter(x => x.endsWith('.md'));
  if (!files.length) throw new Error('Brak snów do pracy');
  for (const file of files) {
    const content = await readFile(path.join(dreams, file), 'utf8');
    if (content.trim().length < 100) throw new Error(`Podejrzanie krótki sen: ${file}`);
  }
  const registry = await loadMaterialRegistry(root);
  const ideaFiles = (await readdir(ideas)).filter(x => x.endsWith('.md') && x !== 'README.md');
  const expected = [
    ...files.map(file => ({ materialType: 'dream', slug: path.basename(file, '.md') })),
    ...ideaFiles.map(file => ({ materialType: 'idea', slug: path.basename(file, '.md') }))
  ];
  for (const item of expected) {
    if (!findMaterial(registry, item.materialType, item.slug)) throw new Error(`Brak materialId: ${item.materialType}/${item.slug}.`);
  }
  if (registry.materials.length !== expected.length) throw new Error('Rejestr materiałów zawiera brakujący lub nadmiarowy wpis.');

  const sidecars = await loadAllGenerationSidecars(root);
  for (const sidecar of sidecars) {
    const material = findMaterialById(registry, sidecar.materialId);
    if (!material) throw new Error(`Osierocony sidecar: ${sidecar.materialId}.`);
    if (material.materialType !== sidecar.materialType || material.slug !== sidecar.slug) {
      throw new Error(`Sidecar ${sidecar.materialId} nie odpowiada rejestrowi materiałów.`);
    }
  }
  console.log(`OK: ${files.length} snów, ${ideaFiles.length} pomysłów, ${sidecars.length} sidecarów; brak wymaganego połączenia z API.`);
}
export async function writer(filename, { projectRoot = root, generateFn = generate } = {}) {
  if (!filename || !safeName(filename)) throw new Error('Podaj nazwę pliku .md, np. npm run writer -- sen-o-trzecim-krzesle.md');
  const sourceDream = await loadRegisteredDream(projectRoot, filename);
  const registry = await loadMaterialRegistry(projectRoot);
  const sourceMaterial = findMaterial(registry, 'dream', path.basename(filename, '.md'));
  const existingIdea = registry.materials.find(material =>
    material.materialType === 'idea' && material.sourceMaterialId === sourceMaterial.materialId
  );
  if (existingIdea) {
    throw new Error(`Dla snu ${sourceMaterial.slug} istnieje już pomysł: ${existingIdea.slug}.`);
  }
  const instructions = await readFile(path.join(projectRoot, 'config/writer.md'), 'utf8');
  const result = await generateFn(instructions, `Sen źródłowy: ${filename}\n\n${sourceDream.content}`);
  const publishedAt = publishedAtFromMarkdown(sourceDream.content);
  const dateFrontmatter = publishedAt ? `---\npublishedAt: "${publishedAt}"\n---\n\n` : '';
  const output = `${dateFrontmatter}<!-- SOURCE: sny-iskry/${filename} -->\n\n${result.text}\n`;
  const ideaDirectory = path.join(projectRoot, 'automatyzacje-md');
  const filepath = await saveNew(ideaDirectory, `${path.basename(filename, '.md')}-automatyzacja`, output);
  const metadata = await recordWithoutRiskingContent({
    root: projectRoot,
    filepath,
    materialType: 'idea',
    sourceSlug: path.basename(filename, '.md'),
    result,
    purpose: 'idea_interpretation',
    processVersion: 'writer-v1'
  });
  console.log(`Zapisano interpretację Writera: ${path.relative(projectRoot, filepath)}`);
  if (metadata) console.log(`Material ID: ${metadata.materialId}; run ID: ${metadata.run.runId}`);
  console.log(`Zużycie tokenów (API): ${JSON.stringify(result.usage || {})}`);
}
async function dream() {
  const instructions = await readFile(path.join(root, 'config/dream.md'), 'utf8');
  const result = await generate(instructions, 'Napisz nowy, oryginalny Sen Iskry. Topic free.');
  const filename = await saveNew(dreams, `${date()}-sen-iskry`, result.text + '\n');
  const metadata = await recordWithoutRiskingContent({
    filepath: filename,
    materialType: 'dream',
    result,
    purpose: 'dream_generation',
    processVersion: 'dream-v1'
  });
  console.log(`Zapisano: ${path.relative(root, filename)}`);
  if (metadata) console.log(`Material ID: ${metadata.materialId}; run ID: ${metadata.run.runId}`);
  console.log(`Zużycie tokenów (API): ${JSON.stringify(result.usage || {})}`);
}

async function registerDream(filename, { materialId } = {}) {
  const { material, created } = await registerDreamMaterial(root, filename, { materialId });
  console.log(`${created ? 'Zarejestrowano nowy sen' : 'Sen był już zarejestrowany'}: ${material.slug}`);
  console.log(`Material ID: ${material.materialId}`);
}

export function parseDreamRegisterArgs(args) {
  const [filename, ...options] = args;
  if (!filename || !safeName(filename)) {
    throw new Error('Podaj nazwę pliku .md, np. npm run dream:register -- nowy-sen.md [--material-id UUID]');
  }

  let materialId;
  for (let index = 0; index < options.length; index++) {
    const option = options[index];
    if (option === '--material-id') {
      if (materialId !== undefined || !options[index + 1] || options[index + 1].startsWith('--')) {
        throw new Error('Opcja --material-id wymaga jednego UUID i może wystąpić tylko raz.');
      }
      materialId = options[++index];
    } else if (option.startsWith('--material-id=')) {
      if (materialId !== undefined || option.length === '--material-id='.length) {
        throw new Error('Opcja --material-id wymaga jednego UUID i może wystąpić tylko raz.');
      }
      materialId = option.slice('--material-id='.length);
    } else {
      throw new Error(`Nieznana opcja rejestracji snu: ${option}`);
    }
  }
  return { filename, materialId };
}

async function importDreams(args) {
  let dryRun = true;
  let mode = null;
  let sourceRef = DEFAULT_SOURCE_REF;
  let newOnly = false;
  for (const argument of args) {
    if (argument === '--dry-run' || argument === '--apply') {
      if (mode && mode !== argument) throw new Error('Wybierz tylko jedną opcję: --dry-run albo --apply.');
      mode = argument;
      dryRun = argument === '--dry-run';
    } else if (argument.startsWith('--source-ref=')) {
      sourceRef = argument.slice('--source-ref='.length);
    } else if (argument === '--new-only') {
      newOnly = true;
    } else {
      throw new Error(`Nieznana opcja importu snów: ${argument}`);
    }
  }
  const report = await importDreamArchive({ repositoryRoot: root, projectRoot: root, ref: sourceRef, dryRun, newOnly });
  console.log(JSON.stringify(report, null, 2));
  if (report.items.some(item => item.status === 'conflict' || item.status === 'error')) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [command, ...args] = process.argv.slice(2);
    const arg = args[0];
    if (command === 'list') await list();
    else if (command === 'check') await check();
    else if (command === 'writer') await writer(arg);
    else if (command === 'dream' || command === 'dream:generate') await dream();
    else if (command === 'dream:register') {
      const { filename, materialId } = parseDreamRegisterArgs(args);
      await registerDream(filename, { materialId });
    }
    else if (command === 'dream:import') await importDreams(args);
    else throw new Error('Komendy: npm run list | check | dream:register -- PLIK.md [--material-id UUID] | dream:import [--dry-run|--apply] [--new-only] [--source-ref=REF] | dream[:generate] | writer -- PLIK.md');
  } catch (e) { console.error('Błąd:', e.message); process.exitCode = 1; }
}
