import { useEffect, useMemo, useState } from 'react';

export type NameMap = Record<string, string>;

const CACHE_KEY = 'winterco.entity-names.v2';
const ESI_NAMES_URL = 'https://esi.evetech.net/latest/universe/names/';
const BATCH_SIZE = 1000;
const CACHE_LIMIT = 20000;
const listeners = new Set<() => void>();
let memoryCache: NameMap | null = null;
let cacheVersion = 0;
const pending = new Map<string, Promise<NameMap>>();

function readCache(): NameMap {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) as Record<string, unknown> : {};
    memoryCache = Object.fromEntries(Object.entries(parsed).filter(([, name]) => typeof name === 'string')) as NameMap;
  } catch {
    memoryCache = {};
  }
  return memoryCache ?? {};
}

function notify(): void {
  cacheVersion += 1;
  listeners.forEach((listener) => listener());
}

function writeCache(values: NameMap): void {
  const merged = { ...readCache(), ...values };
  memoryCache = merged;
  try {
    const keys = Object.keys(merged);
    const persisted = { ...merged };
    for (const key of keys.slice(0, Math.max(0, keys.length - CACHE_LIMIT))) delete persisted[key];
    localStorage.setItem(CACHE_KEY, JSON.stringify(persisted));
  } catch {
    // Storage is optional; a private browsing session can reject writes.
  }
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

function resolveNames(ids: number[]): Promise<NameMap> {
  const batches = ids.reduce<number[][]>((result, id) => {
    if (result[result.length - 1].length === BATCH_SIZE) result.push([]);
    result[result.length - 1].push(id);
    return result;
  }, [[]]);
  const key = ids.join(',');
  const existing = pending.get(key);
  if (existing) return existing;
  const request = Promise.all(batches.map(resolveBatch)).then((rows) => {
    const resolved = Object.assign({}, ...rows) as NameMap;
    writeCache(resolved);
    pending.delete(key);
    return resolved;
  }).catch((error) => {
    pending.delete(key);
    throw error;
  });
  pending.set(key, request);
  return request;
}

export function useEntityNames(ids: Array<number | null | undefined>): NameMap {
  const key = useMemo(() => {
    const unique = Array.from(new Set(ids.filter((id): id is number => id !== undefined && id !== null && Number.isSafeInteger(id) && id > 0)));
    unique.sort((left, right) => left - right);
    return unique.join(',');
  }, [ids]);
  const numericIds = useMemo(() => key ? key.split(',').map(Number) : [], [key]);
  const [version, setVersion] = useState(cacheVersion);
  const [loadedKey, setLoadedKey] = useState('');

  useEffect(() => {
    const listener = () => setVersion(cacheVersion);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);

  useEffect(() => {
    const cached = readCache();
    const missing = numericIds.filter((id) => cached[id] === undefined);
    setLoadedKey(key);
    if (missing.length) void resolveNames(missing).catch(() => {});
  }, [numericIds, key]);

  return useMemo(() => {
    const cached = readCache();
    // Read all cached names, not just this page's IDs: this keeps existing IDs
    // rendered while a new page's IDs are being resolved.
    return cached;
  }, [version, loadedKey]);
}
