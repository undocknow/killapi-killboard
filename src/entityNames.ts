import { useEffect, useMemo, useState } from 'react';

export type NameMap = Record<string, string>;

const CACHE_DB = 'winterco.entity-names';
const CACHE_STORE = 'names';
const ESI_NAMES_URL = 'https://esi.evetech.net/latest/universe/names/';
const BATCH_SIZE = 1000;
const listeners = new Set<() => void>();
const pending = new Map<number, Promise<void>>();
let memoryCache: NameMap | null = null;
let cacheVersion = 0;
let databasePromise: Promise<IDBDatabase | null> | null = null;

function notify(): void {
  cacheVersion += 1;
  listeners.forEach((listener) => listener());
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    const request = indexedDB.open(CACHE_DB, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(CACHE_STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return databasePromise;
}

async function readPersisted(): Promise<NameMap> {
  const database = await openDatabase();
  if (!database) return {};
  return new Promise((resolve) => {
    const request = database.transaction(CACHE_STORE, 'readonly').objectStore(CACHE_STORE).getAll();
    request.onsuccess = () => resolve(Object.fromEntries((request.result as Array<{ id: number; name: string }>).map((entry) => [entry.id, entry.name])));
    request.onerror = () => resolve({});
  });
}

async function writePersisted(values: NameMap): Promise<void> {
  const database = await openDatabase();
  if (!database) return;
  const transaction = database.transaction(CACHE_STORE, 'readwrite');
  const store = transaction.objectStore(CACHE_STORE);
  for (const [id, name] of Object.entries(values)) store.put({ id: Number(id), name });
}

function cachedNames(): NameMap {
  return memoryCache ?? {};
}

function updateCache(values: NameMap): void {
  memoryCache = { ...cachedNames(), ...values };
  void writePersisted(values);
  notify();
}

async function resolveBatch(ids: number[]): Promise<NameMap> {
  const response = await fetch(ESI_NAMES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ids),
  });
  if (response.status === 400 || response.status === 404) {
    if (ids.length === 1) return { [ids[0]]: '' };
    const middle = Math.floor(ids.length / 2);
    const [left, right] = await Promise.all([
      resolveBatch(ids.slice(0, middle)),
      resolveBatch(ids.slice(middle)),
    ]);
    return { ...left, ...right };
  }
  if (!response.ok) throw new Error(`ESI names returned ${response.status}`);
  const rows = await response.json() as Array<{ id: number; name: string }>;
  return Object.fromEntries(rows.map((row) => [row.id, row.name]));
}

function resolveNames(ids: number[]): void {
  const missing = ids.filter((id) => cachedNames()[id] === undefined && !pending.has(id));
  for (let start = 0; start < missing.length; start += BATCH_SIZE) {
    const batch = missing.slice(start, start + BATCH_SIZE);
    const request = resolveBatch(batch).then((resolved) => updateCache(resolved)).catch(() => {});
    for (const id of batch) pending.set(id, request.then(() => undefined));
    void request.then(() => {
      for (const id of batch) pending.delete(id);
    });
  }
}

export function useEntityNames(ids: Array<number | null | undefined>): NameMap {
  const key = useMemo(() => {
    const unique = Array.from(new Set(ids.filter((id): id is number => id !== undefined && id !== null && Number.isSafeInteger(id) && id > 0)));
    unique.sort((left, right) => left - right);
    return unique.join(',');
  }, [ids]);
  const numericIds = useMemo(() => key ? key.split(',').map(Number) : [], [key]);
  const [version, setVersion] = useState(cacheVersion);
  const [ready, setReady] = useState(memoryCache !== null);

  useEffect(() => {
    const listener = () => setVersion(cacheVersion);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);

  useEffect(() => {
    if (memoryCache) return;
    void readPersisted().then((cached) => {
      memoryCache = cached;
      setReady(true);
      notify();
      resolveNames(numericIds);
    });
  }, [numericIds]);

  useEffect(() => {
    resolveNames(numericIds);
  }, [numericIds, ready]);

  return useMemo(() => cachedNames(), [version]);
}
