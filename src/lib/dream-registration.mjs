import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { findMaterial, findMaterialById, isMaterialId, loadMaterialRegistry, saveMaterialRegistry } from './material-registry.mjs';

export const isSafeDreamFilename = name => typeof name === 'string'
  && /^[\p{L}\p{N}._-]+\.md$/u.test(name)
  && !name.startsWith('.')
  && name !== '..';

async function readDream(root, filename) {
  if (!isSafeDreamFilename(filename)) throw new Error('Podaj nazwę pliku .md z sny-iskry/, np. ocean-na-lisciu.md');
  const filepath = path.join(root, 'sny-iskry', filename);
  let content;
  try {
    content = await readFile(filepath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`Nie znaleziono snu: sny-iskry/${filename}.`);
    throw error;
  }
  if (content.trim().length < 100) throw new Error(`Podejrzanie krótki sen: ${filename}`);
  return { filepath, content, slug: path.basename(filename, '.md') };
}

export async function registerDream(root, filename, { materialId: externalMaterialId, content } = {}) {
  if (!isSafeDreamFilename(filename)) throw new Error('Podaj nazwę pliku .md z sny-iskry/, np. ocean-na-lisciu.md');
  if (externalMaterialId !== undefined && !isMaterialId(externalMaterialId)) {
    throw new Error(`Niepoprawny zewnętrzny materialId: ${externalMaterialId}.`);
  }
  if (content !== undefined && (typeof content !== 'string' || content.trim().length < 100)) {
    throw new Error(`Podejrzanie krótki plik Markdown: ${filename}`);
  }

  const filepath = path.join(root, 'sny-iskry', filename);
  let createdFile = false;
  try {
    if (content !== undefined) {
      await mkdir(path.dirname(filepath), { recursive: true });
      try {
        const existingContent = await readFile(filepath, 'utf8');
        if (existingContent !== content) throw new Error(`Plik sny-iskry/${filename} już istnieje z inną treścią.`);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        await writeFile(filepath, content, { encoding: 'utf8', flag: 'wx' });
        createdFile = true;
      }
    }

    const dream = await readDream(root, filename);
    const registry = await loadMaterialRegistry(root);
    const existing = findMaterial(registry, 'dream', dream.slug);
    if (existing) {
      if (externalMaterialId && existing.materialId !== externalMaterialId) {
        throw new Error(`Konflikt materialId dla snu ${dream.slug}: produkcyjne ${existing.materialId}, źródłowe ${externalMaterialId}.`);
      }
      if (content !== undefined && (await readFile(filepath, 'utf8')) !== content) {
        throw new Error(`Treść istniejącego snu ${dream.slug} różni się od źródła.`);
      }
      return { material: existing, created: false };
    }

    const materialId = externalMaterialId || randomUUID();
    const owner = findMaterialById(registry, materialId);
    if (owner) {
      throw new Error(`materialId ${materialId} jest już używany przez ${owner.materialType}/${owner.slug}.`);
    }

    const material = { materialId, materialType: 'dream', slug: dream.slug };
    registry.materials.push(material);
    await saveMaterialRegistry(root, registry);
    return { material, created: true };
  } catch (error) {
    if (createdFile) await unlink(filepath).catch(() => {});
    throw error;
  }
}

export async function loadRegisteredDream(root, filename) {
  const dream = await readDream(root, filename);
  const registry = await loadMaterialRegistry(root);
  const material = findMaterial(registry, 'dream', dream.slug);
  if (!material) {
    throw new Error(`Sen ${dream.slug} nie jest zarejestrowany. Uruchom: npm run dream:register -- ${filename}`);
  }
  return dream;
}
