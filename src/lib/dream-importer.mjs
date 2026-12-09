import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { isSafeDreamFilename, registerDream } from './dream-registration.mjs';
import { writeJsonAtomic } from './atomic-json.mjs';
import {
  findMaterial, findMaterialById, isMaterialId, loadMaterialRegistry, validateMaterialRegistry
} from './material-registry.mjs';

const DEFAULT_SOURCE_REF = 'origin/archive/sny-iskry';
const refPattern = /^[A-Za-z0-9._/-]+$/;

const normalizeLines = content => content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').normalize('NFC');
const normalizeTechnical = content => normalizeLines(content).replace(/\n$/, '');
const fingerprint = content => createHash('sha256').update(normalizeTechnical(content), 'utf8').digest('hex');
const rawFingerprint = content => createHash('sha256').update(content, 'utf8').digest('hex');
const RECONCILIATION_PATH = path.join('data', 'registry', 'reconciliation.json');

function splitMarkdown(content) {
  const normalized = normalizeLines(content);
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) return { metadata: '', body: normalized };
  return { metadata: match[1], body: normalized.slice(match[0].length) };
}

function normalizeEditorialBody(body) {
  const lines = normalizeLines(body).split('\n');
  const edits = new Set();
  let inFence = false;
  let fenceMarker = null;
  let fenceLength = 0;
  const result = [];
  let firstHeading = true;
  for (const line of lines) {
    const fence = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (!inFence) { inFence = true; fenceMarker = fence[1][0]; fenceLength = fence[1].length; }
      else if (fence[1][0] === fenceMarker && fence[1].length >= fenceLength && /^\s*$/.test(line.slice(fence[0].length))) {
        inFence = false;
        fenceMarker = null;
        fenceLength = 0;
      }
      result.push(line);
      continue;
    }
    if (inFence) { result.push(line); continue; }

    let normalizedLine = line;
    if (normalizedLine.trim() === '') {
      if (normalizedLine !== '') edits.add('białe znaki w pustej linii');
      normalizedLine = '';
    }
    if (firstHeading && /^# Sen Iskry:\s+/.test(normalizedLine)) {
      normalizedLine = normalizedLine.replace(/^# Sen Iskry:\s+/, '# ');
      edits.add('prefix „Sen Iskry:” w głównym nagłówku');
    }
    if (/^\*\*Zajezdnia Pogód Odroczonych\*\*$/.test(normalizedLine)) {
      normalizedLine = '## Zajezdnia Pogód Odroczonych';
      edits.add('pogrubiony tytuł sekcji ↔ nagłówek H2');
    }
    if (normalizedLine.startsWith('# ')) firstHeading = false;

    if (normalizedLine === '' && result.at(-1) === '') {
      edits.add('nadmiarowe kolejne puste linie');
      continue;
    }
    result.push(normalizedLine);
  }
  return { value: result.join('\n').replace(/\n$/, ''), edits: [...edits] };
}

function editorialFingerprint(content) {
  const { metadata, body } = splitMarkdown(content);
  return createHash('sha256').update(`${metadata}\0${normalizeEditorialBody(body).value}`, 'utf8').digest('hex');
}

function compareContent(left, right) {
  if (left === right) return { kind: 'identical', leftHash: fingerprint(left), rightHash: fingerprint(right) };
  const a = splitMarkdown(left);
  const b = splitMarkdown(right);
  const bodyA = normalizeTechnical(a.body);
  const bodyB = normalizeTechnical(b.body);
  if (bodyA === bodyB) {
    const technicalDifferences = [
      ...(left.replace(/\r\n?/g, '\n') !== right.replace(/\r\n?/g, '\n') ? ['normalizacja Unicode NFC'] : []),
      ...((left.match(/\r\n|\n|\r/g) || []).join('|') !== (right.match(/\r\n|\n|\r/g) || []).join('|') ? ['różnice LF/CRLF'] : []),
      ...(left.startsWith('\uFEFF') !== right.startsWith('\uFEFF') ? ['znacznik BOM'] : []),
      ...(a.metadata !== b.metadata ? ['metadane Markdown'] : []),
      ...(bodyA === bodyB && normalizeLines(a.body) !== normalizeLines(b.body) ? ['końcowy znak nowej linii'] : [])
    ];
    return {
      kind: a.metadata === b.metadata ? (left === right ? 'identical' : 'equivalent') : 'metadata-different',
      leftHash: fingerprint(left), rightHash: fingerprint(right), technicalDifferences
    };
  }
  const editorialA = normalizeEditorialBody(a.body);
  const editorialB = normalizeEditorialBody(b.body);
  if (a.metadata === b.metadata && editorialA.value === editorialB.value) {
    return {
      kind: 'editorial-equivalent', leftHash: fingerprint(left), rightHash: fingerprint(right),
      editorialDifferences: [...new Set([...editorialA.edits, ...editorialB.edits])]
    };
  }
  if (editorialA.value === editorialB.value && a.metadata !== b.metadata) {
    return { kind: 'metadata-different', leftHash: fingerprint(left), rightHash: fingerprint(right) };
  }
  return { kind: 'different', leftHash: fingerprint(left), rightHash: fingerprint(right) };
}

async function loadReconciliationLedger(projectRoot) {
  const filepath = path.join(projectRoot, RECONCILIATION_PATH);
  let ledger;
  try { ledger = JSON.parse(await readFile(filepath, 'utf8')); }
  catch (error) {
    if (error.code === 'ENOENT') return { filepath, ledger: { schemaVersion: 1, mappings: [] } };
    throw new Error(`Nie można odczytać rejestru uzgodnień: ${error.message}`);
  }
  if (ledger?.schemaVersion !== 1 || !Array.isArray(ledger.mappings)) {
    throw new Error('Rejestr uzgodnień ma niepoprawną strukturę; operacja zatrzymana.');
  }
  const seen = new Map();
  for (const mapping of ledger.mappings) {
    if (!isMaterialId(mapping.sourceMaterialId) || !isMaterialId(mapping.targetMaterialId)
      || typeof mapping.sourceCommit !== 'string' || typeof mapping.contentHash !== 'string') {
      throw new Error('Rejestr uzgodnień zawiera niepoprawne mapowanie; operacja zatrzymana.');
    }
    const prior = seen.get(mapping.sourceMaterialId);
    if (prior) throw new Error(prior !== mapping.targetMaterialId
      ? 'Rejestr uzgodnień mapuje jedno UUID źródłowe do wielu celów.'
      : 'Rejestr uzgodnień zawiera powtórzone mapowanie UUID.');
    seen.set(mapping.sourceMaterialId, mapping.targetMaterialId);
  }
  return { filepath, ledger };
}

function gitBuffer(repositoryRoot, args) {
  return execFileSync('git', args, { cwd: repositoryRoot, encoding: 'buffer', stdio: ['ignore', 'pipe', 'pipe'] });
}

function decodeUtf8(buffer, label) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    throw new Error(`${label} nie zawiera poprawnego UTF-8.`);
  }
}

export function resolveArchiveCommit(repositoryRoot, ref = DEFAULT_SOURCE_REF) {
  if (typeof ref !== 'string' || !refPattern.test(ref) || ref.startsWith('-')) {
    throw new Error(`Niepoprawna nazwa refa archiwum: ${ref}.`);
  }
  const output = execFileSync('git', ['rev-parse', '--verify', `${ref}^{commit}`], {
    cwd: repositoryRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
  }).trim();
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(output)) {
    throw new Error(`Git zwrócił niepoprawny SHA dla refa ${ref}.`);
  }
  return output;
}

/** Reads the registry and direct dream Markdown files from one immutable Git commit. */
export function readDreamArchiveSnapshot({ repositoryRoot = process.cwd(), ref = DEFAULT_SOURCE_REF } = {}) {
  const commit = resolveArchiveCommit(repositoryRoot, ref);
  let registry;
  try {
    const rawRegistry = gitBuffer(repositoryRoot, ['show', `${commit}:data/materials.json`]);
    registry = JSON.parse(decodeUtf8(rawRegistry, 'data/materials.json'));
  } catch (error) {
    throw new Error(`Nie można odczytać data/materials.json z archiwalnego commita ${commit}: ${error.message}`);
  }

  const tree = gitBuffer(repositoryRoot, ['-c', 'core.quotepath=false', 'ls-tree', '-r', '-z', '--name-only', commit, '--', 'sny-iskry/']);
  const files = tree.toString('utf8').split('\0').filter(Boolean)
    .filter(filename => path.posix.dirname(filename) === 'sny-iskry' && filename.endsWith('.md'));
  const dreams = new Map();
  for (const filename of files) {
    const bytes = gitBuffer(repositoryRoot, ['show', `${commit}:${filename}`]);
    dreams.set(path.posix.basename(filename), decodeUtf8(bytes, filename));
  }
  return { sourceRef: ref, sourceCommit: commit, registry, dreams };
}

function addItem(report, status, filename, slug, materialId, reason, extra = {}) {
  const defaultClass = { ready: 'NEW', skipped: 'IDENTICAL', conflict: 'IDENTITY_CONFLICT', error: 'INVALID' }[status] || status;
  report.items.push({ status, classification: extra.classification || defaultClass, filename, slug, ...(materialId ? { materialId } : {}), reason, ...extra });
}

function addSummary(report) {
  report.summary = Object.fromEntries(['NEW', 'IDENTICAL', 'EQUIVALENT', 'ALIAS', 'CONTENT_CONFLICT', 'IDENTITY_CONFLICT', 'INVALID']
    .map(classification => [classification, report.items.filter(item => item.classification === classification).length]));
  report.summary.MISSING_SOURCE_REGISTRATION = report.items.filter(item => item.classification === 'MISSING_SOURCE_REGISTRATION').length;
  report.summary.equivalentKinds = {
    technical: report.items.filter(item => item.classification === 'EQUIVALENT' && item.equivalenceKind === 'technical').length,
    editorial: report.items.filter(item => item.classification === 'EQUIVALENT' && item.equivalenceKind === 'editorial').length
  };
  return report;
}

async function indexProductionContent(projectRoot, registry) {
  const byHash = new Map();
  const all = [];
  const knownBySlug = new Map(registry.materials.map(item => [item.slug, item]));
  const knownDreams = new Map(registry.materials.filter(item => item.materialType === 'dream').map(item => [item.slug, item]));
  let entries = [];
  try { entries = await readdir(path.join(projectRoot, 'sny-iskry'), { withFileTypes: true }); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  for (const entry of entries.filter(item => item.isFile() && item.name.endsWith('.md'))) {
    const content = await readFile(path.join(projectRoot, 'sny-iskry', entry.name), 'utf8');
    const key = fingerprint(content);
    const list = byHash.get(key) || [];
    const record = { filename: entry.name, material: knownDreams.get(path.basename(entry.name, '.md')) || null, content };
    list.push(record);
    byHash.set(key, list);
    all.push(record);
  }
  return { byHash, all, knownBySlug };
}

export async function planDreamImport({ projectRoot = process.cwd(), snapshot }) {
  if (!snapshot?.registry || !(snapshot.dreams instanceof Map)
    || !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(snapshot.sourceCommit || '')) {
    throw new Error('Niekompletny snapshot archiwum; wymagany jest SHA, rejestr i mapa plików.');
  }

  const production = await loadMaterialRegistry(projectRoot);
  const productionFiles = await indexProductionContent(projectRoot, production);
  await loadReconciliationLedger(projectRoot);
  const report = {
    sourceRef: snapshot.sourceRef,
    sourceCommit: snapshot.sourceCommit,
    dryRun: true,
    applied: false,
    items: []
  };

  const archiveValidation = validateMaterialRegistry(snapshot.registry);
  if (!archiveValidation.valid) {
    for (const message of archiveValidation.errors) addItem(report, 'error', null, null, null, `Niepoprawny rejestr archiwalny: ${message}`);
    for (const filename of snapshot.dreams.keys()) addItem(report, 'error', filename, path.basename(filename, '.md'), null, 'Import zatrzymany z powodu niepoprawnego rejestru archiwalnego.');
    return addSummary(report);
  }

  const dreamRecords = snapshot.registry.materials.filter(item => item.materialType === 'dream');
  const recordsBySlug = new Map(dreamRecords.map(item => [item.slug, item]));
  const filenames = [...snapshot.dreams.keys()].sort((a, b) => a.localeCompare(b, 'pl'));
  const sourceHashes = new Map();

  for (const filename of filenames) {
    const content = snapshot.dreams.get(filename);
    if (!isSafeDreamFilename(filename)) {
      addItem(report, 'error', filename, null, null, 'Nazwa pliku nie jest bezpiecznym plikiem Markdown w sny-iskry/.');
      continue;
    }
    if (typeof content !== 'string' || content.trim().length < 100) {
      addItem(report, 'error', filename, path.basename(filename, '.md'), null, 'Brak treści UTF-8 lub materiał jest krótszy niż 100 znaków.');
      continue;
    }
    const slug = path.basename(filename, '.md');
    const source = recordsBySlug.get(slug);
    if (!source) {
      const candidates = productionFiles.all
        .map(file => ({ file, comparison: compareContent(content, file.content) }))
        .filter(match => ['identical', 'equivalent', 'editorial-equivalent'].includes(match.comparison.kind));
      const uniqueTarget = candidates.length === 1 ? candidates[0] : null;
      const missingSourceRegistration = uniqueTarget?.file.material?.slug === slug;
      addItem(report, 'error', filename, slug, null,
        `Brak rekordu dream dla sluga pliku w archiwalnym data/materials.json.${missingSourceRegistration ? ' Treść odpowiada istniejącemu materiałowi produkcyjnemu; pominięto bez generowania UUID.' : candidates.length ? ' Istnieją możliwe dopasowania, ale tożsamość nie jest jednoznaczna.' : ''}`,
        {
          classification: missingSourceRegistration ? 'MISSING_SOURCE_REGISTRATION' : 'INVALID',
          ...(uniqueTarget ? { targetMaterialId: uniqueTarget.file.material.materialId, targetSlug: uniqueTarget.file.material.slug,
            sourceRawHash: rawFingerprint(content), sourceTechnicalHash: fingerprint(content), sourceEditorialHash: editorialFingerprint(content),
            targetRawHash: rawFingerprint(uniqueTarget.file.content), targetTechnicalHash: fingerprint(uniqueTarget.file.content), targetEditorialHash: editorialFingerprint(uniqueTarget.file.content), equivalenceKind: uniqueTarget.comparison.kind } : {}),
          ...(candidates.length ? { candidateMatches: candidates.map(({ file, comparison }) => ({ filename: file.filename, materialId: file.material?.materialId || null, slug: file.material?.slug || path.basename(file.filename, '.md'), relation: comparison.kind })) } : {})
        });
      continue;
    }
    if (!isMaterialId(source.materialId)) {
      addItem(report, 'error', filename, slug, source.materialId, 'Niepoprawny UUID źródłowy.');
      continue;
    }
    if (source.slug !== slug) {
      addItem(report, 'error', filename, slug, source.materialId, `Slug rejestru (${source.slug}) nie zgadza się z nazwą pliku.`);
      continue;
    }
    const contentHash = editorialFingerprint(content);
    const duplicateFiles = sourceHashes.get(contentHash) || [];
    duplicateFiles.push(filename);
    sourceHashes.set(contentHash, duplicateFiles);
  }

  for (const source of dreamRecords) {
    const filename = `${source.slug}.md`;
    if (!snapshot.dreams.has(filename)) {
      addItem(report, 'error', filename, source.slug, source.materialId, 'Rekord dream archiwum nie ma odpowiadającego pliku Markdown w tym samym commicie.');
    }
  }

  for (const filename of filenames) {
    if (!isSafeDreamFilename(filename)) continue;
    const slug = path.basename(filename, '.md');
    const source = recordsBySlug.get(slug);
    const content = snapshot.dreams.get(filename);
    if (!source || !isMaterialId(source.materialId) || typeof content !== 'string' || content.trim().length < 100) continue;
    const contentHash = editorialFingerprint(content);
    const rawHash = rawFingerprint(content);
    const technicalHash = fingerprint(content);
    const identicalSourceFiles = sourceHashes.get(contentHash) || [];
    if (identicalSourceFiles.length > 1) {
      addItem(report, 'conflict', filename, slug, source.materialId, 'Identyczna treść występuje w archiwum pod różnymi nazwami; tożsamość wymaga rozstrzygnięcia.', { classification: 'IDENTITY_CONFLICT', duplicateFiles: identicalSourceFiles.filter(name => name !== filename) });
      continue;
    }

    const existing = findMaterial(production, 'dream', slug);
    const existingFile = path.join(projectRoot, 'sny-iskry', filename);
    const sourceOwner = findMaterialById(production, source.materialId);
    if (existing) {
      let existingContent = null;
      try { existingContent = await readFile(existingFile, 'utf8'); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      const comparison = existingContent === null ? null : compareContent(content, existingContent);
      if (comparison && ['identical', 'equivalent', 'editorial-equivalent'].includes(comparison.kind)) {
        const sameId = existing.materialId === source.materialId;
        const classification = sameId ? (comparison.kind === 'identical' ? 'IDENTICAL' : 'EQUIVALENT') : 'ALIAS';
        const equivalenceKind = comparison.kind === 'editorial-equivalent' ? 'editorial' : comparison.kind === 'equivalent' ? 'technical' : null;
        const differences = comparison.technicalDifferences?.length ? ` Różnice techniczne/metadanych: ${comparison.technicalDifferences.join(', ')}.` : '';
        const editorialDifferences = comparison.editorialDifferences?.length ? ` Różnice redakcyjne: ${comparison.editorialDifferences.join(', ')}.` : '';
        addItem(report, 'skipped', filename, slug, source.materialId,
          `${classification === 'ALIAS' ? 'Zgodny materiał ma inne UUID; zachowano produkcyjne ID.' : classification === 'EQUIVALENT' ? `Treść jest równoważna po normalizacji ${equivalenceKind === 'editorial' ? 'redakcyjnej' : 'technicznej'}.` : 'Slug, UUID i plik są identyczne.'}${differences}${editorialDifferences}`,
          { classification, ...(equivalenceKind ? { equivalenceKind } : {}), targetMaterialId: existing.materialId, targetSlug: existing.slug, contentHash: technicalHash, sourceContentHash: technicalHash,
            technicalDifferences: comparison.technicalDifferences || [], editorialDifferences: comparison.editorialDifferences || [],
            sourceRawHash: rawHash, sourceTechnicalHash: technicalHash, sourceEditorialHash: contentHash,
            targetRawHash: existingContent === null ? null : rawFingerprint(existingContent), targetTechnicalHash: existingContent === null ? null : fingerprint(existingContent), targetEditorialHash: existingContent === null ? null : editorialFingerprint(existingContent) });
      } else {
        const sameId = existing.materialId === source.materialId;
        addItem(report, 'conflict', filename, slug, source.materialId,
          `${comparison?.kind === 'metadata-different' ? 'Treść literacka jest zgodna, ale metadane Markdown różnią się i wymagają przeglądu.' : sameId ? 'UUID jest zgodny, ale treść literacka różni się.' : `Slug istnieje pod innym UUID; produkcyjne ID ${existing.materialId} pozostaje bez zmian, a treść także się różni.`}${existingContent === null ? ' Brak pliku produkcyjnego.' : ''}`,
          { classification: comparison?.kind === 'metadata-different' ? 'IDENTITY_CONFLICT' : sameId ? 'CONTENT_CONFLICT' : 'IDENTITY_CONFLICT', productionMaterialId: existing.materialId, targetMaterialId: existing.materialId, contentHash: technicalHash, targetContentHash: existingContent === null ? null : fingerprint(existingContent), sourceRawHash: rawHash, sourceTechnicalHash: technicalHash, sourceEditorialHash: contentHash, targetRawHash: existingContent === null ? null : rawFingerprint(existingContent), targetTechnicalHash: existingContent === null ? null : fingerprint(existingContent), targetEditorialHash: existingContent === null ? null : editorialFingerprint(existingContent) });
      }
      continue;
    }
    if (sourceOwner) {
      const ownerFile = sourceOwner.materialType === 'dream' ? productionFiles.all.find(item => item.material?.materialId === source.materialId) : null;
      const comparison = ownerFile ? compareContent(content, ownerFile.content) : null;
      if (ownerFile && ['identical', 'equivalent', 'editorial-equivalent'].includes(comparison.kind)) {
        addItem(report, 'skipped', filename, slug, source.materialId, 'Ten sam materiał ma produkcyjny slug/UUID; zachowano produkcyjną tożsamość.', {
          classification: 'ALIAS', targetMaterialId: sourceOwner.materialId, targetSlug: sourceOwner.slug, contentHash: technicalHash,
          equivalenceKind: comparison.kind === 'editorial-equivalent' ? 'editorial' : comparison.kind === 'equivalent' ? 'technical' : 'identical',
          technicalDifferences: comparison.technicalDifferences || [], editorialDifferences: comparison.editorialDifferences || [],
          sourceRawHash: rawHash, sourceTechnicalHash: technicalHash, sourceEditorialHash: contentHash,
          targetRawHash: rawFingerprint(ownerFile.content), targetTechnicalHash: fingerprint(ownerFile.content), targetEditorialHash: editorialFingerprint(ownerFile.content)
        });
      } else {
        addItem(report, 'conflict', filename, slug, source.materialId, `UUID jest już przypisany do ${sourceOwner.materialType}/${sourceOwner.slug}, ale treść nie jest równoważna.`, {
          classification: 'IDENTITY_CONFLICT', targetMaterialId: sourceOwner.materialId, contentHash: technicalHash, targetContentHash: ownerFile ? fingerprint(ownerFile.content) : null, sourceRawHash: rawHash, sourceTechnicalHash: technicalHash, sourceEditorialHash: contentHash
        });
      }
      continue;
    }
    const sameContent = productionFiles.all
      .map(item => ({ item, comparison: compareContent(content, item.content) }))
      .filter(match => ['identical', 'equivalent', 'editorial-equivalent', 'metadata-different'].includes(match.comparison.kind));
    if (sameContent.length) {
      const match = sameContent.length === 1 ? sameContent[0] : null;
      const target = match?.item;
      if (target?.material && ['identical', 'equivalent', 'editorial-equivalent'].includes(match.comparison.kind)) addItem(report, 'skipped', filename, slug, source.materialId, `Treść ${match.comparison.kind === 'identical' ? 'identyczna' : match.comparison.kind === 'equivalent' ? 'równoważna technicznie' : 'równoważna redakcyjnie'} istnieje pod innym slugiem; zachowano produkcyjne UUID.${match.comparison.technicalDifferences?.length ? ` Różnice: ${match.comparison.technicalDifferences.join(', ')}.` : ''}${match.comparison.editorialDifferences?.length ? ` Różnice redakcyjne: ${match.comparison.editorialDifferences.join(', ')}.` : ''}`, {
        classification: 'ALIAS', targetMaterialId: target.material.materialId, targetSlug: target.material.slug, contentHash: technicalHash,
        equivalenceKind: match.comparison.kind === 'editorial-equivalent' ? 'editorial' : match.comparison.kind === 'equivalent' ? 'technical' : 'identical',
        technicalDifferences: match.comparison.technicalDifferences || [], editorialDifferences: match.comparison.editorialDifferences || [],
        sourceRawHash: rawHash, sourceTechnicalHash: technicalHash, sourceEditorialHash: contentHash,
        targetRawHash: rawFingerprint(target.content), targetTechnicalHash: fingerprint(target.content), targetEditorialHash: editorialFingerprint(target.content)
      });
      else if (match && match.comparison.kind === 'metadata-different' && match.item.material) addItem(report, 'conflict', filename, slug, source.materialId, 'Treść literacka odpowiada materiałowi pod innym slugiem, ale metadane różnią się; mapowanie wymaga przeglądu.', {
        classification: 'IDENTITY_CONFLICT', targetMaterialId: match.item.material.materialId, duplicateFiles: sameContent.map(({ item }) => item.filename), contentHash: technicalHash
      });
      else addItem(report, 'conflict', filename, slug, source.materialId, 'Treść identyczna lub równoważna występuje w produkcji, ale tożsamość celu jest niejednoznaczna.', {
        classification: 'IDENTITY_CONFLICT', duplicateFiles: sameContent.map(({ item }) => item.filename), contentHash: technicalHash
      });
      continue;
    }
    const slugOwner = productionFiles.knownBySlug.get(slug);
    if (slugOwner) {
      addItem(report, 'conflict', filename, slug, source.materialId, `Slug istnieje w rejestrze jako ${slugOwner.materialType}; nie zostanie nadpisany.`, { classification: 'IDENTITY_CONFLICT', targetMaterialId: slugOwner.materialId, contentHash });
      continue;
    }
    try {
      await readFile(existingFile);
      addItem(report, 'conflict', filename, slug, source.materialId, 'Plik o tym slugu istnieje bez zgodnego wpisu dream; nie zostanie nadpisany.');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      addItem(report, 'ready', filename, slug, source.materialId, 'Nowy sen z poprawnym UUID źródłowym może zostać zaimportowany.', { contentHash: technicalHash, sourceContentHash: technicalHash, sourceRawHash: rawHash, sourceTechnicalHash: technicalHash, sourceEditorialHash: contentHash, targetMaterialId: source.materialId });
    }
  }
  return addSummary(report);
}

export async function importDreamArchive({
  repositoryRoot = process.cwd(), projectRoot = process.cwd(), ref = DEFAULT_SOURCE_REF,
  dryRun = true, newOnly = false, registerDreamFn = registerDream
} = {}) {
  const snapshot = readDreamArchiveSnapshot({ repositoryRoot, ref });
  const report = await planDreamImport({ projectRoot, snapshot });
  report.dryRun = dryRun;
  report.applyScope = newOnly ? 'NEW-only' : 'NEW-and-confirmed-mappings';
  if (dryRun) return report;

  const { filepath: ledgerPath, ledger } = await loadReconciliationLedger(projectRoot);
  let ledgerChanged = false;

  for (const item of report.items.filter(entry => entry.status === 'ready' || (!newOnly && entry.status === 'skipped' && ['ALIAS', 'EQUIVALENT'].includes(entry.classification)))) {
    if (item.status === 'skipped' && item.targetMaterialId && item.targetMaterialId !== item.materialId) {
      const prior = ledger.mappings.find(mapping => mapping.sourceMaterialId === item.materialId);
      if (prior && prior.targetMaterialId !== item.targetMaterialId) {
        item.status = 'conflict';
        item.classification = 'IDENTITY_CONFLICT';
        item.reason = 'Istniejące mapowanie identyfikatora archiwalnego wskazuje inny docelowy UUID.';
        continue;
      }
      if (!prior) {
        ledger.mappings.push({
          sourceMaterialId: item.materialId,
          targetMaterialId: item.targetMaterialId,
          slug: item.slug,
          sourceRef: ref,
          sourceCommit: report.sourceCommit,
          contentHash: item.sourceContentHash || item.contentHash,
          sourceRawHash: item.sourceRawHash || null,
          editorialContentHash: item.sourceEditorialHash || null,
          classification: item.classification,
          resolutionStatus: 'confirmed-equivalence'
        });
        ledgerChanged = true;
      }
      item.status = 'mapped';
      continue;
    }
    try {
      const result = await registerDreamFn(projectRoot, item.filename, {
        materialId: item.materialId,
        content: snapshot.dreams.get(item.filename)
      });
      item.status = result.created ? 'imported' : 'skipped';
      item.reason = result.created ? 'Zaimportowano treść i rekord z archiwalnym UUID.' : 'Materiał pojawił się już z tym samym UUID; zachowano idempotencję.';
    } catch (error) {
      item.status = 'error';
      item.reason = error.message;
    }
  }
  if (ledgerChanged) await writeJsonAtomic(ledgerPath, ledger);
  report.applied = ledgerChanged || report.items.some(item => item.status === 'imported');
  return addSummary(report);
}

export { DEFAULT_SOURCE_REF };
