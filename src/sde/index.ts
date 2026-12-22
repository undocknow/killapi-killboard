import { fetchBaseSde, fetchPreviewSde, fetchRelease, fetchTypeDogma, type Release } from './load';
import { applyPatch } from './patch';
import { patchSources } from './sources';
import { createSdeFile, createTextsFile } from './write';
import type { SdeData } from './model';

export interface SdeFiles { build: number; sde: Uint8Array; texts: Uint8Array; missing: Set<number> }

const DB = 'killboard-sde';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function cached(): Promise<{ build: number; data: SdeData } | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get('base');
    request.onsuccess = () => resolve(request.result as { build: number; data: SdeData } | undefined);
    request.onerror = () => reject(request.error);
  });
}

async function store(build: number, data: SdeData): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ build, data }, 'base');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function baseData(release: Release): Promise<SdeData> {
  const hit = await cached().catch(() => undefined);
  if (hit?.build === release.buildNumber) return hit.data;
  const data = await fetchBaseSde(release);
  await store(release.buildNumber, data).catch(() => undefined);
  return data;
}

/**
 * Build the fit engine's data from the current CCP SDE. The base index is
 * cached by build; only the type dogma of this fit and its skills is fetched
 * for each kill.
 */
export async function loadSdeFiles(typeIds: number[]): Promise<SdeFiles> {
  const release = await fetchRelease();
  const base = await baseData(release);
  const data = structuredClone(base);
  const ids = new Set(typeIds);
  for (const item of data.types.values()) {
    if (item.categoryId === 16 && item.published) ids.add(item.id);
  }
  // The fitting UI also needs the other members of a charge group.
  for (const id of typeIds) {
    const item = data.types.get(id);
    if (!item) continue;
    for (const other of data.types.values()) if (other.groupId === item.groupId) ids.add(other.id);
  }
  const missing = await fetchTypeDogma(data, release, ids);
  applyPatch(data, patchSources, true);
  return { build: release.buildNumber, sde: createSdeFile(data), texts: createTextsFile(data), missing };
}

/** Fetch only the fit types for a preview wheel, before the full SDE is ready. */
export async function loadPreviewSdeFiles(typeIds: number[]): Promise<SdeFiles> {
  const release = await fetchRelease();
  const data = await fetchPreviewSde(release, typeIds);
  return { build: release.buildNumber, sde: createSdeFile(data), texts: createTextsFile(data), missing: new Set<number>() };
}
