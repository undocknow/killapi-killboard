import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Search } from 'lucide-react';
import { fetchKills, fetchKill, fetchTopK } from '../api';
import { startStream, type StreamEvent, type StreamStatus } from '../stream';
import { characterImage, entityImage, formatIsk, formatNumber, formatTime, shipImage, shipRender } from '../format';
import type { KillDetail, KillSummary, TopKill, TopKResponse } from '../types';
import { KillsTable } from '../components/KillsTable';
import { useEntityNames, type NameMap } from '../entityNames';
import { isStructureGroupName, resolveStructureVictim } from '../victim';

const filters = [
  ['all', 'All'], ['highsec', 'High'], ['lowsec', 'Low'], ['nullsec', 'Null'], ['wspace', 'W-Space'],
  ['pochven', 'Pochven'], ['abyssal', 'Abyssal'], ['solo', 'Solo'], ['npc', 'NPC'],
  ['5b', '+5b'], ['10b', '+10b'], ['t1', 'T1'], ['t2', 'T2'], ['t3', 'T3'],
];

type ValuableTab = 'kills' | 'ships' | 'structures';
type RankKind = 'character' | 'corporation' | 'alliance' | 'faction' | 'ship' | 'system' | 'region';

const homeTopBoxes: Array<{ title: string; kind: RankKind; limit: number }> = [
  { title: 'Top Characters', kind: 'character', limit: 10 },
  { title: 'Top Corporations', kind: 'corporation', limit: 10 },
  { title: 'Top Alliances', kind: 'alliance', limit: 10 },
  { title: 'Top Factions', kind: 'faction', limit: 6 },
  { title: 'Top Ships', kind: 'ship', limit: 10 },
  { title: 'Top Systems', kind: 'system', limit: 10 },
  { title: 'Top Regions', kind: 'region', limit: 10 },
];

interface RankEntry { id: number; name: string; count: number; image?: string; href: string; }

function rankTop(top: TopKResponse | null, kind: RankKind, names: NameMap, limit: number): RankEntry[] | undefined {
  const values = kind === 'character' ? top?.killerCharacter : kind === 'corporation' ? top?.killerCorp : kind === 'alliance' ? top?.killerAlliance : kind === 'faction' ? top?.killerFaction : kind === 'ship' ? top?.killerShip : kind === 'system' ? top?.systems : kind === 'region' ? top?.regions : undefined;
  if (!values) return undefined;
  return values.map((entry) => {
    const id = entry.id;
    const fallback = kind === 'character' ? `Character ${id}` : kind === 'corporation' ? `Corporation ${id}` : kind === 'alliance' ? `Alliance ${id}` : kind === 'faction' ? `Faction ${id}` : kind === 'ship' ? `Ship ${id}` : kind === 'system' ? `System ${id}` : `Region ${id}`;
    const name = names[id] || entry.name || fallback;
    const image = kind === 'character' ? characterImage(id, 32) : kind === 'corporation' ? entityImage('corporation', id, 32) : kind === 'alliance' ? entityImage('alliance', id, 32) : kind === 'ship' ? shipImage(id, 32) : undefined;
    const href = kind === 'character' || kind === 'corporation' || kind === 'alliance' ? `/entity/${kind}/${id}` : kind === 'ship' ? `/kills?ship_type_id=${id}` : kind === 'system' ? `/entity/system/${id}` : `/kills?region_id=${id}`;
    return { id, name, count: entry.count, image, href };
  }).slice(0, limit);
}

function topWindowLabel(window: string | undefined): string {
  if (!window) return 'Last 7 days';
  const value = window.trim();
  const days = /^(\d+)d$/i.exec(value);
  if (days) {
    const count = Number(days[1]);
    return count === 1 ? 'Last 1 day' : `Last ${count} days`;
  }
  const hours = /^(\d+)h$/i.exec(value);
  if (hours) {
    const count = Number(hours[1]);
    return count === 1 ? 'Last 1 hour' : `Last ${count} hours`;
  }
  return `Last ${value}`;
}

interface ValuableDetail {
  isStructure: boolean;
  shipName: string | null;
  victimName: string | null;
  victimCorporationName: string | null;
  victimAllianceName: string | null;
}

function valuableDetailFromKill(detail: KillDetail): ValuableDetail {
  return {
    isStructure: isStructureGroupName(detail.victim.ship_group_name),
    shipName: detail.victim.ship_name,
    victimName: detail.victim.character_name,
    victimCorporationName: detail.victim.corporation_name,
    victimAllianceName: detail.victim.alliance_name,
  };
}

function valuableIsStructure(kill: TopKill, detail: ValuableDetail | undefined): boolean {
  if (typeof kill.isStructure === 'boolean') return kill.isStructure;
  const category = kill.category || kill.shipGroupName;
  if (category) return isStructureGroupName(category);
  return detail?.isStructure ?? false;
}

function TopRankCard({ title, entries, loading, error, onRetry, periodLabel }: { title: string; entries: RankEntry[]; loading: boolean; error: string; onRetry: () => void; periodLabel: string }) {
  if (loading) return (
    <section className="top-box glass-panel top-box-loading" aria-busy="true">
      <h2>{title}</h2>
      <div className="top-box-entries" aria-hidden="true">{Array.from({ length: 3 }, (_, index) => <div className="top-box-entry" key={index}><span className="top-rank">{index + 1}</span><span className="top-image" /><span className="top-skeleton-line" style={{ flex: '1 1 auto' }} /><span className="top-skeleton-count" /></div>)}</div>
      <div className="top-footer" role="status">Loading {periodLabel.toLowerCase()} rankings…</div>
    </section>
  );
  if (error) return (
    <section className="top-box glass-panel">
      <h2>{title}</h2>
      <div className="top-footer" role="status" title={error}>{error.includes('timed out') || error.startsWith('408:') ? 'Rankings timed out.' : 'Rankings unavailable.'}</div>
      <button className="top-box-retry" type="button" onClick={onRetry}>Retry</button>
    </section>
  );
  if (!entries.length) return (
    <section className="top-box glass-panel">
      <h2>{title}</h2>
      <div className="top-footer">No data for {periodLabel.toLowerCase()}.</div>
    </section>
  );
  return (
    <section className="top-box glass-panel">
      <h2>{title}</h2>
      <div className="top-box-entries">{entries.map((entry, index) => <Link className="top-box-entry" to={entry.href} key={entry.id}><span className="top-rank">{index + 1}</span><span className="top-image">{entry.image ? <img src={entry.image} alt={entry.name} width="24" height="24" loading="lazy" /> : <MapPin size={13} />}</span><span className="top-name">{entry.name}</span><span className="top-count">{formatNumber(entry.count)}</span></Link>)}</div>
    </section>
  );
}

function ValuableCard({ kill, detail, names }: { kill: TopKill; detail?: ValuableDetail; names: NameMap }) {
  const name = kill.shipName || detail?.shipName || names[kill.shipID] || kill.victimName || `Ship ${kill.shipID}`;
  const victimCharacter = kill.victimName || detail?.victimName || (kill.victimCharacterID ? names[kill.victimCharacterID] : '') || '';
  const corporation = kill.victimCorporationName || detail?.victimCorporationName || (kill.victimCorporationID ? names[kill.victimCorporationID] : '') || '';
  const alliance = kill.victimAllianceName || detail?.victimAllianceName || (kill.victimAllianceID ? names[kill.victimAllianceID] : '') || '';
  const structure = valuableIsStructure(kill, detail);
  const structureIdentity = structure && !victimCharacter && !kill.victimCharacterID
    ? resolveStructureVictim({ corporation, alliance })
    : null;
  const victim = structureIdentity ? structureIdentity.primary : victimCharacter || 'Unknown victim';
  const secondary = structureIdentity ? structureIdentity.secondary : corporation;
  return (
    <Link className="valuable-card" to={`/killmail/${kill.killID}`}>
      {shipRender(kill.shipID, 256) && <img className="valuable-ship" src={shipRender(kill.shipID, 256)} alt={name} width="256" height="256" loading="lazy" />}
      <span className="valuable-shade" />
      <span className="valuable-isk">{formatIsk(kill.value).replace(/ ISK$/, '')}</span>
      <span className="valuable-labels"><strong>{name}</strong><span>{victim}</span>{secondary && <span>{secondary}</span>}</span>
    </Link>
  );
}

function ActivityWidget({ activity, loading, error, periodLabel, onRetry }: {
  activity: TopKResponse['activity'];
  loading: boolean;
  error: string;
  periodLabel: string;
  onRetry: () => void;
}) {
  if (loading) return (
    <section className="activity-widget glass-panel" aria-busy="true">
      <header><h2>Current Activity</h2><p>Active PVP ({periodLabel.toLowerCase()})</p></header>
      <div className="activity-rows" aria-hidden="true">{Array.from({ length: 7 }, (_, index) => <span className="activity-skeleton" key={index} />)}</div>
    </section>
  );
  if (error || !activity) return error ? (
    <section className="activity-widget glass-panel">
      <header><h2>Current Activity</h2><p>Active PVP ({periodLabel.toLowerCase()})</p></header>
      <div className="activity-error" role="status">{error.includes('timed out') || error.startsWith('408:') ? 'Activity timed out.' : 'Activity unavailable.'}<button type="button" onClick={onRetry}>Retry</button></div>
    </section>
  ) : null;
  const rows: Array<[string, number]> = [
    ['Characters', activity.characters],
    ['Corporations', activity.corporations],
    ['Alliances', activity.alliances],
    ['Ships', activity.ships],
    ['Systems', activity.systems],
    ['Regions', activity.regions],
    ['Total Kills', activity.kills],
  ];
  return (
    <section className="activity-widget glass-panel" aria-label={`Current Activity — Active PVP ${periodLabel.toLowerCase()}`}>
      <header><h2>Current Activity</h2><p>Active PVP ({periodLabel.toLowerCase()})</p></header>
      <div className="activity-rows">{rows.map(([label, value]) => <div className="activity-row" key={label}><span>{label}</span><strong>{formatNumber(value)}</strong></div>)}</div>
    </section>
  );
}

function streamKill(event: StreamEvent): KillSummary | null {
  const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const number = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;
  const eventData = object(event.data);
  const summary = object(eventData.summary);
  const victim = object(summary.victim);
  const finalBlow = object(summary.final_blow);
  const id = number(summary.killmail_id) ?? number(eventData.killmail_id);
  const shipTypeId = number(victim.ship_type_id);
  if (id === null || shipTypeId === null) return null;
  return {
    killmail_id: id,
    killmail_hash: String(summary.killmail_hash ?? eventData.killmail_hash ?? ''),
    killmail_time: String(summary.killmail_time ?? ''),
    total_value: number(summary.total_value),
    attacker_count: number(summary.attackers_count) ?? 0,
    is_npc: Boolean(summary.npc_only),
    is_solo: Boolean(summary.solo),
    ship_type_id: shipTypeId,
    ship_name: null,
    ship_group_id: number(summary.ship_group),
    ship_group_name: null,
    ship_market_path: null,
    meta_group_id: null,
    victim_character_id: number(victim.character_id),
    victim_character_name: null,
    victim_corporation_id: number(victim.corporation_id),
    victim_corporation_name: null,
    victim_alliance_id: number(victim.alliance_id),
    victim_alliance_name: null,
    victim_faction_id: number(victim.faction_id),
    final_blow_character_id: number(finalBlow.character_id),
    final_blow_character_name: null,
    final_blow_corporation_id: number(finalBlow.corporation_id),
    final_blow_corporation_name: null,
    final_blow_alliance_id: number(finalBlow.alliance_id),
    final_blow_alliance_name: null,
    final_blow_ship_type_id: number(finalBlow.ship_type_id),
    final_blow_ship_name: null,
    solar_system_id: number(summary.solar_system_id) ?? 0,
    solar_system_name: null,
    solar_system_security: null,
    constellation_id: number(summary.constellation_id),
    constellation_name: null,
    region_id: number(summary.region_id),
    region_name: null,
  };
}

function detailToSummary(detail: KillDetail, previous: KillSummary): KillSummary {
  const final = detail.attackers.find((attacker) => attacker.final_blow);
  return {
    ...previous,
    total_value: detail.total_value,
    attacker_count: detail.attacker_count,
    is_npc: detail.is_npc,
    is_solo: detail.is_solo,
    ship_name: detail.victim.ship_name,
    ship_group_id: detail.victim.ship_group_id,
    ship_group_name: detail.victim.ship_group_name,
    victim_character_id: detail.victim.character_id,
    victim_character_name: detail.victim.character_name,
    victim_corporation_id: detail.victim.corporation_id,
    victim_corporation_name: detail.victim.corporation_name,
    victim_alliance_id: detail.victim.alliance_id,
    victim_alliance_name: detail.victim.alliance_name,
    final_blow_character_id: final?.character_id ?? null,
    final_blow_character_name: final?.character_name ?? null,
    final_blow_corporation_id: final?.corporation_id ?? null,
    final_blow_corporation_name: final?.corporation_name ?? null,
    final_blow_alliance_id: final?.alliance_id ?? null,
    final_blow_alliance_name: final?.alliance_name ?? null,
    final_blow_ship_type_id: final?.ship_type_id ?? null,
    final_blow_ship_name: final?.ship_name ?? null,
    solar_system_name: detail.solar_system_name,
    solar_system_security: detail.solar_system_security,
    constellation_id: detail.constellation_id,
    constellation_name: detail.constellation_name,
    region_name: detail.region_name,
  };
}

function dayLabel(value: string): string {
  const date = new Date(value);
  const day = date.getUTCDate();
  const suffix = day % 10 === 1 && day % 100 !== 11 ? 'st' : day % 10 === 2 && day % 100 !== 12 ? 'nd' : day % 10 === 3 && day % 100 !== 13 ? 'rd' : 'th';
  const label = `${day}${suffix} ${date.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })} ${date.getUTCFullYear()}`;
  return value.slice(0, 10) === new Date().toISOString().slice(0, 10) ? `Today (${label})` : label;
}

function killTime(value: string): number {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

function mergeStreamKill(current: KillSummary[], next: KillSummary, limit: number): KillSummary[] {
  const merged = [next, ...current.filter((kill) => kill.killmail_id !== next.killmail_id)];
  merged.sort((left, right) => killTime(right.killmail_time) - killTime(left.killmail_time) || right.killmail_id - left.killmail_id);
  return merged.slice(0, limit);
}

export function HomePage() {
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(50);
  const [valuableTab, setValuableTab] = useState<ValuableTab>('kills');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [liveStatus, setLiveStatus] = useState<StreamStatus>('connecting');
  const [kills, setKills] = useState<KillSummary[]>([]);
  const [top, setTop] = useState<TopKResponse | null>(null);
  const [topLoading, setTopLoading] = useState(true);
  const [topError, setTopError] = useState('');
  const [topReloadKey, setTopReloadKey] = useState(0);
  const [valuableDetails, setValuableDetails] = useState<Record<number, ValuableDetail>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const killsRef = useRef<KillSummary[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const dateWindow = selectedDate ? { from: `${selectedDate}T00:00:00Z`, to: `${selectedDate}T23:59:59Z` } : {};
    try {
      const result = await fetchKills({ ...dateWindow, limit, before: cursor, type: filter === 'all' ? undefined : filter });
      killsRef.current = result.data;
      setKills(result.data);
      setNextCursor(result.pagination.cursor ? String(result.pagination.cursor) : null);
      setHasMore(result.pagination.hasMore);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
    setLoading(false);
  }, [filter, limit, cursor, selectedDate]);

  useEffect(() => { void load(); }, [load]);

  // Top statistics use an explicit fixed 7d window, independent of the kill-list filters/date/live stream.
  useEffect(() => {
    let cancelled = false;
    setTopLoading(true);
    setTopError('');
    fetchTopK({ k: 10, period: '7d' }).then((result) => {
      if (!cancelled) setTop(result);
    }).catch((reason) => {
      if (cancelled) return;
      setTop(null);
      setTopError(reason instanceof Error ? reason.message : String(reason));
    }).finally(() => {
      if (!cancelled) setTopLoading(false);
    });
    return () => { cancelled = true; };
  }, [topReloadKey]);

  useEffect(() => {
    const items = top?.topValue || [];
    if (!items.length) {
      setValuableDetails({});
      return;
    }
    let cancelled = false;
    setValuableDetails({});
    void Promise.all(items.map(async (item) => {
      try {
        return [item.killID, valuableDetailFromKill(await fetchKill(String(item.killID)))] as const;
      } catch {
        return null;
      }
    })).then((entries) => {
      if (cancelled) return;
      const next: Record<number, ValuableDetail> = {};
      for (const entry of entries) if (entry) next[entry[0]] = entry[1];
      setValuableDetails(next);
    });
    return () => { cancelled = true; };
  }, [top]);

  useEffect(() => startStream({
    protocol: 'native',
    onEvent: (event) => {
      if (cursor || selectedDate || filter !== 'all') return;
      const next = streamKill(event);
      if (!next) return;
      const current = killsRef.current;
      const duplicate = current.some((kill) => kill.killmail_id === next.killmail_id);
      const oldest = current.length >= limit ? killTime(current[current.length - 1].killmail_time) : -Infinity;
      if (!duplicate && killTime(next.killmail_time) < oldest) return;
      const merged = mergeStreamKill(current, next, limit);
      if (!merged.some((kill) => kill.killmail_id === next.killmail_id)) return;
      killsRef.current = merged;
      setKills(merged);
      void fetchKill(String(next.killmail_id)).then((detail) => {
        setKills((current) => {
          const updated = current.map((kill) => kill.killmail_id === next.killmail_id ? detailToSummary(detail, kill) : kill);
          killsRef.current = updated;
          return updated;
        });
      }).catch(() => {});
    },
    onStatus: setLiveStatus,
  }), [cursor, selectedDate, filter, limit]);

  const nameIds = useMemo(() => [
    ...kills.flatMap((kill) => [
      kill.victim_character_name ? null : kill.victim_character_id,
      kill.victim_corporation_name ? null : kill.victim_corporation_id,
      kill.victim_alliance_name ? null : kill.victim_alliance_id,
      kill.victim_faction_id,
      kill.ship_name ? null : kill.ship_type_id,
      kill.solar_system_name ? null : kill.solar_system_id,
      kill.constellation_name ? null : kill.constellation_id,
      kill.region_name ? null : kill.region_id,
    ]),
    ...(top?.topValue || []).flatMap((kill) => [kill.shipID, kill.victimCharacterID, kill.victimCorporationID, kill.victimAllianceID]),
    ...(top?.ships || []).map((entry) => entry.id),
    ...(top?.shipGroups || []).map((entry) => entry.id),
    ...(top?.systems || []).map((entry) => entry.id),
    ...(top?.regions || []).map((entry) => entry.id),
    ...(top?.victimCorp || []).map((entry) => entry.id),
    ...(top?.victimAlliance || []).map((entry) => entry.id),
    ...(top?.killerCharacter || []).map((entry) => entry.id),
    ...(top?.killerShip || []).map((entry) => entry.id),
    ...(top?.killerCorp || []).map((entry) => entry.id),
    ...(top?.killerAlliance || []).map((entry) => entry.id),
    ...(top?.killerFaction || []).map((entry) => entry.id),
  ], [kills, top]);
  const names = useEntityNames(nameIds);
  const topPeriodLabel = topWindowLabel(top?.window);
  const topGeneratedLabel = top?.generatedAt && !Number.isNaN(new Date(top.generatedAt).getTime()) ? formatTime(top.generatedAt) : null;
  const topTruncated = top?.truncated === true;
  const topTruncatedNote = 'Ranking window contains more kills than the sample limit; results use the sampled subset.';
  const topErrorNote = topError.includes('timed out') || topError.startsWith('408:') ? 'Rankings timed out.' : 'Rankings unavailable.';
  const topPeriodTitle = [topPeriodLabel, topGeneratedLabel ? `Updated ${topGeneratedLabel}` : null, topTruncated ? 'Partial sample' : null].filter(Boolean).join(' · ');
  const topBoxes = useMemo(() => homeTopBoxes.map((box) => ({ ...box, entries: rankTop(top, box.kind, names, box.limit) ?? [] })), [names, top]);
  const valuable = top?.topValue || [];
  const visibleValuable = useMemo(() => valuableTab === 'kills' ? valuable : valuable.filter((kill) => valuableTab === 'ships' ? !valuableIsStructure(kill, valuableDetails[kill.killID]) : valuableIsStructure(kill, valuableDetails[kill.killID])), [valuable, valuableTab, valuableDetails]);
  const newestKill = kills.reduce<KillSummary | undefined>((latest, kill) => !latest || killTime(kill.killmail_time) > killTime(latest.killmail_time) ? kill : latest, undefined);
  const dayHeading = selectedDate ? dayLabel(selectedDate) : newestKill ? dayLabel(newestKill.killmail_time) : 'Latest';
  const retryTop = () => setTopReloadKey((value) => value + 1);

  const changeFilter = (value: string) => { setFilter(value); setCursor(undefined); setCursorHistory([]); setPage(1); };
  const changeLimit = (value: number) => { setLimit(value); setCursor(undefined); setCursorHistory([]); setPage(1); };
  const changeDate = (value: string) => { setSelectedDate(value === new Date().toISOString().slice(0, 10) ? '' : value); setCursor(undefined); setCursorHistory([]); setPage(1); };
  const nextPage = () => { if (!hasMore || !nextCursor) return; setCursorHistory((previous) => [...previous, cursor || '']); setCursor(nextCursor); setPage((value) => value + 1); };
  const previousPage = () => { const previous = cursorHistory[cursorHistory.length - 1]; if (previous === undefined) return; setCursorHistory((history) => history.slice(0, -1)); setCursor(previous || undefined); setPage((value) => Math.max(1, value - 1)); };
  const pager = <nav className="kill-pager" aria-label="Kill list pages"><button type="button" aria-label="Previous page" disabled={!cursorHistory.length} onClick={previousPage}>‹</button><span className="kill-page-number active">{page}</span><button type="button" aria-label="Next page" disabled={!hasMore || !nextCursor} onClick={nextPage}>›</button></nav>;

  return (
    <div className="home-page homepage">
      <h1 className="sr-only">WinterCo Killboard — EVE Online Killboard</h1>
      <section className="valuable glass-panel" id="most-valuable">
        <div className="valuable-head">
          <div className="valuable-tabs" role="tablist" aria-label="Most valuable kills">
            {(['kills', 'ships', 'structures'] as ValuableTab[]).map((tab) => <button key={tab} type="button" role="tab" aria-selected={valuableTab === tab} className={`valuable-tab${valuableTab === tab ? ' active' : ''}`} onClick={() => setValuableTab(tab)}><span className="tab-long">Most Valuable {tab === 'kills' ? 'Kills' : tab === 'ships' ? 'Ships' : 'Structures'}</span><span className="tab-short">{tab === 'kills' ? 'Kills' : tab === 'ships' ? 'Ships' : 'Structures'}</span></button>)}
          </div>
          <span className="valuable-period" title={topTruncated ? `${topPeriodTitle} — ${topTruncatedNote}` : topPeriodTitle}>{topPeriodLabel}{topGeneratedLabel ? ` · Updated ${topGeneratedLabel}` : ''}{topTruncated ? ' · Partial sample' : ''}</span>
        </div>
        <div id="valuable-panel" role="tabpanel">
          {topLoading ? <p className="valuable-state valuable-loading" role="status">Loading Most Valuable…</p>
            : topError ? <div className="valuable-state valuable-error" role="status" title={topError}><span>{topErrorNote}</span><button className="valuable-retry" type="button" onClick={retryTop}>Retry</button></div>
              : visibleValuable.length ? <div className="valuable-grid">{visibleValuable.slice(0, 8).map((kill) => <ValuableCard key={kill.killID} kill={kill} detail={valuableDetails[kill.killID]} names={names} />)}</div>
                : <p className="valuable-state">{valuableTab === 'kills' ? 'No kills' : valuableTab === 'ships' ? 'No ships' : 'No structures'} in the {topPeriodLabel.toLowerCase()}</p>}
        </div>
      </section>
      <div className="home-grid">
        <div className="home-kills">
          <section className="kill-list" id="kill-list">
            <div className="kill-toolbar">
              <div className="kill-toolbar-left"><span className={`live-stream-status ${liveStatus}`} role="status" aria-label={liveStatus === 'live' ? 'Live — connected' : liveStatus === 'retrying' ? 'Reconnecting' : liveStatus === 'connecting' ? 'Connecting to live feed' : 'Disconnected'} title={liveStatus === 'live' ? 'Live — connected' : liveStatus === 'retrying' ? 'Reconnecting' : liveStatus === 'connecting' ? 'Connecting to live feed' : 'Disconnected'}><i aria-hidden="true" />{liveStatus === 'live' ? 'Live' : liveStatus === 'retrying' ? 'Retrying' : liveStatus === 'connecting' ? 'Connecting' : 'Offline'}</span><div className="kill-limits" aria-label="Kills per page">{[10, 25, 50, 100].map((value) => <button type="button" className={`kill-limit${limit === value ? ' active' : ''}`} aria-pressed={limit === value} onClick={() => changeLimit(value)} key={value}>{value}</button>)}</div><button type="button" className="kill-filter-trigger" aria-label="Show kill list filters" aria-expanded={showFilters} title="Filter killlist" onClick={() => setShowFilters((value) => !value)}><Search size={14} /></button></div>
              <div className="kill-day-controls"><label className="kill-date-picker"><CalendarDays size={13} /><input type="date" aria-label="Kill date" value={selectedDate} max={new Date().toISOString().slice(0, 10)} onChange={(event) => changeDate(event.target.value)} onClick={(event) => event.currentTarget.showPicker?.()} /><span className="kill-day-heading">{dayHeading}</span></label>{selectedDate && <button className="kill-date-clear" type="button" onClick={() => changeDate('')}>Latest</button>}</div>
              {pager}
            </div>
            <div className="kill-filter-panel" hidden={!showFilters}><div className="kill-filter-options">{filters.map(([value, label]) => <button type="button" aria-pressed={filter === value} onClick={() => changeFilter(value)} key={value}>{label}</button>)}</div></div>
            <KillsTable kills={kills} loading={loading} error={error} compact />
            {kills.length > 0 && <div className="kill-bottom-pager">{pager}</div>}
          </section>
        </div>
        <aside className="home-top-list" aria-label={`Top pilots and places — ${topPeriodLabel}`}>
          <ActivityWidget activity={top?.activity} loading={topLoading} error={topError} periodLabel={topPeriodLabel} onRetry={retryTop} />
          <div className="home-top-meta" title={topTruncated ? `${topPeriodTitle} — ${topTruncatedNote}` : topPeriodTitle}>
            <strong>{topPeriodLabel}</strong>
            {topGeneratedLabel && <small>Updated {topGeneratedLabel}</small>}
            {topTruncated && <span className="top-truncated" title={topTruncatedNote}>Partial sample</span>}
          </div>
          {topBoxes.map((box) => <TopRankCard key={box.kind} title={box.title} entries={box.entries} loading={topLoading} error={topError} onRetry={retryTop} periodLabel={topPeriodLabel} />)}
        </aside>
      </div>
    </div>
  );
}
