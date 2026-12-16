import { useEffect, useMemo, useState } from 'react';

export type NameMap = Record<string, string>;

const CACHE_KEY = 'winterco.entity-names.v2';
const ESI_NAMES_URL = 'https://esi.evetech.net/latest/universe/names/';
const BATCH_SIZE = 1000;
const CACHE_LIMIT = 5000;

function readCache(): NameMap {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return Object.fromEntries(Object.entries(parsed).filter(([, name]) => typeof name === 'string').map(([id, name]) => [Number(id), name]));
  } catch {
    return {};
  }
}

function writeCache(values: NameMap): void {
  try {
    const merged = { ...readCache(), ...values };
    const keys = Object.keys(merged);
    for (const key of keys.slice(0, Math.max(0, keys.length - CACHE_LIMIT))) delete merged[key];
    localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
  } catch {
    // Storage is optional; a private browsing session can reject writes.
  }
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

async function resolveNames(ids: number[]): Promise<NameMap> {
  const batches: Array<Promise<NameMap>> = [];
  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    batches.push(resolveBatch(ids.slice(start, start + BATCH_SIZE)));
  }
  return Object.assign({}, ...await Promise.all(batches));
}

export function useEntityNames(ids: Array<number | null | undefined>): NameMap {
  const key = useMemo(() => {
    const unique = Array.from(new Set(ids.filter((id): id is number => id !== undefined && id !== null && Number.isSafeInteger(id) && id > 0)));
    unique.sort((left, right) => left - right);
    return unique.join(',');
  }, [ids]);
  const numericIds = useMemo(() => key ? key.split(',').map(Number) : [], [key]);
  const [names, setNames] = useState<NameMap>({});

  useEffect(() => {
    let cancelled = false;
    const cached = readCache();
    setNames(cached);
    const missing = numericIds.filter((id) => cached[id] === undefined);
    if (!missing.length) return () => { cancelled = true; };
    resolveNames(missing).then((resolved) => {
      writeCache(resolved);
      if (!cancelled) setNames((current) => ({ ...current, ...resolved }));
    }).catch(() => {
      // Keep the ID fallback when ESI is unavailable.
    });
    return () => { cancelled = true; };
  }, [numericIds, key]);

  return names;
}
