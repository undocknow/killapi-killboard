import { fetchRelease, fetchSde } from './load';
import { applyPatch } from './patch';
import { patchSources } from './sources';
import { createSdeFile, createTextsFile } from './write';

export interface SdeFiles { build: number; sde: Uint8Array; texts: Uint8Array }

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

async function cached(): Promise<SdeFiles | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).get('current');
    request.onsuccess = () => resolve(request.result as SdeFiles | undefined);
    request.onerror = () => reject(request.error);
  });
}

async function store(files: SdeFiles): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(files, 'current');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * The fit engine's data for CCP's current SDE: fetched from sde.evetech.net,
 * patched and serialized in the browser, and kept in IndexedDB until the next
 * SDE build.
 */
export async function loadSdeFiles(): Promise<SdeFiles> {
  const release = await fetchRelease();
  const hit = await cached().catch(() => undefined);
  if (hit && hit.build === release.buildNumber) return hit;

  const data = await fetchSde(release);
  applyPatch(data, patchSources);
  const files = { build: release.buildNumber, sde: createSdeFile(data), texts: createTextsFile(data) };
  await store(files).catch(() => undefined);
  return files;
}
