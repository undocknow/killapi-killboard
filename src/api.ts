import type {
  EntityKind,
  EntityProfile,
  EntitySide,
  EntityStatus,
  EsiKillListResponse,
  EsiKillmail,
  FeedStatus,
  KillDetail,
  KillListResponse,
  QueueStatus,
  RelatedResponse,
  SearchResponse,
  SearchStatus,
  StoreStatus,
  Top10Response,
  TopKResponse,
} from './types';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

const STORAGE_KEY = 'killapi-killboard.api-base';
const DEFAULT_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://killapi.example.com').replace(/\/+$/, '');

export function getApiBase(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_BASE;
  } catch {
    return DEFAULT_BASE;
  }
}

export function setApiBase(value: string): void {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Use an HTTP or HTTPS URL');
  const normalized = url.toString().replace(/\/+$/, '');
  localStorage.setItem(STORAGE_KEY, normalized);
}

export function apiUrl(path: string): string {
  return new URL(path, `${getApiBase()}/`).toString();
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: { Accept: 'application/json', ...options.headers },
  });
  const raw = await response.text();
  let body: unknown = null;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  if (!response.ok) {
    const message = typeof body === 'object' && body && 'message' in body
      ? String(body.message)
      : String(body || response.statusText);
    throw new ApiError(`${response.status}: ${message}`, response.status);
  }
  return body as T;
}

export async function apiText(path: string): Promise<string> {
  const response = await fetch(apiUrl(path));
  if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
  return response.text();
}

const FILTER_ALIASES: Record<string, string> = {
  character_id: 'character',
  corporation_id: 'corporation',
  alliance_id: 'alliance',
  faction_id: 'faction',
  ship_type_id: 'ship_type',
  ship_group_id: 'ship_group',
  system_id: 'system',
  constellation_id: 'constellation',
  region_id: 'region',
};

export function fetchKills(params: Record<string, string | number | undefined> = {}): Promise<KillListResponse> {
  const query = new URLSearchParams();
  Object.entries({ limit: 50, ...params }).forEach(([key, value]) => {
    if (value !== undefined && String(value) !== '') query.set(FILTER_ALIASES[key] || key, String(value));
  });
  return api<KillListResponse>(`/api/killmails?${query}`);
}

export function fetchEntityKills(kind: EntityKind, id: string, side: EntitySide, before?: string): Promise<KillListResponse> {
  return fetchKills({
    [kind]: id,
    role: side === 'losses' ? 'victim' : 'attacker',
    limit: 50,
    before,
  });
}

export async function fetchEntityProfile(kind: EntityKind, id: string, signal?: AbortSignal): Promise<EntityProfile> {
  const path = kind === 'character'
    ? `characters/${id}/`
    : kind === 'corporation'
      ? `corporations/${id}/`
      : kind === 'alliance'
        ? `alliances/${id}/`
        : kind === 'system'
          ? `universe/systems/${id}/`
          : kind === 'constellation'
            ? `universe/constellations/${id}/`
            : `universe/regions/${id}/`;
  const response = await fetch(`https://esi.evetech.net/latest/${path}?datasource=tranquility`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`ESI returned ${response.status}`);
  return response.json();
}

export async function fetchEntityStatus(kind: EntityKind, id: string): Promise<EntityStatus> {
  const [kills, losses] = await Promise.all([
    fetchKills({ [kind]: id, role: 'attacker', limit: 100 }),
    fetchKills({ [kind]: id, role: 'victim', limit: 100 }),
  ]);
  const destroyed = kills.data.length;
  const lost = losses.data.length;
  const soloKills = kills.data.filter((kill) => kill.is_solo).length;
  const avgGangSize = destroyed > 0
    ? kills.data.reduce((sum, kill) => sum + kill.attacker_count, 0) / destroyed
    : 0;
  return { destroyed, lost, soloKills, avgGangSize };
}

export interface TopKOptions {
  k?: number;
  period?: string;
  day?: string;
  timeoutMs?: number;
}

const TOP_TIMEOUT_MS = 30000;

async function fetchTopWithTimeout<T>(path: string, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await api<T>(path, { signal: controller.signal });
  } catch (reason) {
    if (controller.signal.aborted) throw new Error(`Top statistics request timed out after ${Math.round(timeoutMs / 1000)}s`);
    throw reason;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchTopK(options: TopKOptions = {}): Promise<TopKResponse> {
  const query = new URLSearchParams();
  query.set('k', String(options.k ?? 10));
  if (options.period) query.set('period', options.period);
  if (options.day) query.set('day', options.day);
  const timeoutMs = options.timeoutMs ?? TOP_TIMEOUT_MS;
  try {
    return await fetchTopWithTimeout<TopKResponse>(`/api/topk?${query}`, timeoutMs);
  } catch (reason) {
    // Compatibility for backends that have not shipped /api/topk yet. Some legacy deployments
    // reject unknown query paths with 403; timeouts and 408s stay errors so a slow API is not shown as empty.
    if (!(reason instanceof ApiError) || ![403, 404, 405].includes(reason.status)) throw reason;
    const legacyQuery = new URLSearchParams();
    if (options.period) legacyQuery.set('period', options.period);
    if (options.day) legacyQuery.set('day', options.day);
    const suffix = legacyQuery.toString();
    return fetchTopWithTimeout<Top10Response>(`/api/top10${suffix ? `?${suffix}` : ''}`, timeoutMs);
  }
}

export function fetchTop10(day?: string): Promise<TopKResponse>;
export function fetchTop10(options: { period?: string; day?: string }): Promise<TopKResponse>;
export function fetchTop10(input?: string | { period?: string; day?: string }): Promise<TopKResponse> {
  const options = typeof input === 'string' ? { day: input } : input ?? {};
  return fetchTopK({ k: 10, ...options });
}

export function fetchQueueStatus(): Promise<QueueStatus> {
  return api<QueueStatus>('/v1/queue');
}

export function fetchStoreStatus(): Promise<StoreStatus> {
  return api<StoreStatus>('/v1/status');
}

export function fetchSearchStatus(): Promise<SearchStatus> {
  return api<SearchStatus>('/v1/search/status');
}

export function fetchFeedStatus(): Promise<FeedStatus> {
  return api<FeedStatus>('/api/feed/status');
}

export function fetchKill(id: string): Promise<KillDetail> {
  return api<KillDetail>(`/api/killmails/${id}`);
}

export function fetchRelated(systemId: number, relatedTime: string): Promise<RelatedResponse> {
  return api<RelatedResponse>(`/api/related/${systemId}/${relatedTime}/`);
}

export async function fetchBattleKillmails(systemId: number, from: string, to: string): Promise<EsiKillmail[]> {
  const kills = new Map<number, EsiKillmail>();
  let after: number | undefined;
  const seenCursors = new Set<number>();
  do {
    const response = await api<EsiKillListResponse>('/api/killmails/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, system_ids: [systemId], limit: 100, after }),
    });
    for (const kill of response.data) kills.set(kill.killmail_id, kill);
    const cursor = response.pagination.cursor;
    after = cursor ?? undefined;
    if (cursor !== null && seenCursors.has(cursor)) break;
    if (cursor !== null) seenCursors.add(cursor);
    if (!response.pagination.hasMore) break;
  } while (after !== undefined);
  return [...kills.values()];
}

export function fetchEsi(id: string): Promise<Record<string, unknown>> {
  return api<Record<string, unknown>>(`/api/killmails/${id}/esi`);
}

export function fetchFitting(id: string): Promise<Record<string, unknown>> {
  return api<Record<string, unknown>>(`/api/killmails/${id}/fitting`);
}

export function fetchEft(id: string): Promise<string> {
  return apiText(`/api/killmails/${id}/eft`);
}

export function searchUniversal(query: string): Promise<SearchResponse> {
  return api<SearchResponse>(`/api/search?q=${encodeURIComponent(query)}&limit=50`);
}
