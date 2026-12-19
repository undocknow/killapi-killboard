import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Search } from 'lucide-react';
import { fetchKills, fetchKill, fetchTop10 } from '../api';
import { startStream, type StreamEvent, type StreamStatus } from '../stream';
import { characterImage, entityImage, formatIsk, formatNumber, shipImage, shipRender } from '../format';
import type { KillDetail, KillSummary, Top10Response, TopKill } from '../types';
import { KillsTable } from '../components/KillsTable';
import { useEntityNames, type NameMap } from '../entityNames';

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

function rankKills(kills: KillSummary[], kind: RankKind, names: NameMap, limit: number): RankEntry[] {
  const entries = new Map<number, RankEntry>();
  for (const kill of kills) {
    const id = kind === 'character' ? kill.victim_character_id
      : kind === 'corporation' ? kill.victim_corporation_id
        : kind === 'alliance' ? kill.victim_alliance_id
          : kind === 'faction' ? kill.victim_faction_id
            : kind === 'ship' ? kill.ship_type_id
              : kind === 'system' ? kill.solar_system_id : kill.region_id;
    if (!id) continue;
    const fallback = kind === 'character' ? `Character ${id}` : kind === 'corporation' ? `Corporation ${id}` : kind === 'alliance' ? `Alliance ${id}` : kind === 'faction' ? `Faction ${id}` : kind === 'ship' ? `Ship ${id}` : kind === 'system' ? `System ${id}` : `Region ${id}`;
    const name = names[id] || (kind === 'character' ? kill.victim_character_name : kind === 'corporation' ? kill.victim_corporation_name : kind === 'alliance' ? kill.victim_alliance_name : kind === 'ship' ? kill.ship_name : kind === 'system' ? kill.solar_system_name : kind === 'region' ? kill.region_name : null) || fallback;
    const image = kind === 'character' ? characterImage(id, 32) : kind === 'corporation' ? entityImage('corporation', id, 32) : kind === 'alliance' ? entityImage('alliance', id, 32) : kind === 'ship' ? shipImage(id, 32) : undefined;
    const href = kind === 'character' || kind === 'corporation' || kind === 'alliance' ? `/entity/${kind}/${id}` : kind === 'ship' ? `/kills?ship_type_id=${id}` : kind === 'system' ? `/entity/system/${id}` : kind === 'region' ? `/kills?region_id=${id}` : `/kills?faction_id=${id}`;
    const current = entries.get(id);
    if (current) current.count += 1;
    else entries.set(id, { id, name, count: 1, image, href });
  }
  return [...entries.values()].sort((a, b) => b.count - a.count || a.id - b.id).slice(0, limit);
}

function rankTop(top: Top10Response | null, kind: RankKind, names: NameMap, limit: number): RankEntry[] | undefined {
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

function TopRankCard({ title, entries }: { title: string; entries: RankEntry[] }) {
  if (!entries.length) return null;
  return (
    <section className="top-box glass-panel">
      <h2>{title}</h2>
      <div className="top-box-entries">{entries.map((entry, index) => <Link className="top-box-entry" to={entry.href} key={entry.id}><span className="top-rank">{index + 1}</span><span className="top-image">{entry.image ? <img src={entry.image} alt={entry.name} width="24" height="24" loading="lazy" /> : <MapPin size={13} />}</span><span className="top-name">{entry.name}</span><span className="top-count">{formatNumber(entry.count)}</span></Link>)}</div>
    </section>
  );
}

function ValuableCard({ kill, summary, names }: { kill: TopKill; summary?: KillSummary; names: NameMap }) {
  const name = kill.shipName || names[kill.shipID] || summary?.ship_name || kill.victimName || `Ship ${kill.shipID}`;
  const victim = summary && summary.victim_character_id ? names[summary.victim_character_id] || summary.victim_character_name || kill.victimName || `Ship ${kill.shipID}` : kill.victimName || `Ship ${kill.shipID}`;
  const corporation = summary?.victim_corporation_id ? names[summary.victim_corporation_id] || summary.victim_corporation_name || `Corporation ${summary.victim_corporation_id}` : '';
  return (
    <Link className="valuable-card" to={`/killmail/${kill.killID}`}>
      {shipRender(kill.shipID, 256) && <img className="valuable-ship" src={shipRender(kill.shipID, 256)} alt={name} width="256" height="256" loading="lazy" />}
      <span className="valuable-shade" />
      <span className="valuable-isk">{formatIsk(kill.value).replace(/ ISK$/, '')}</span>
      <span className="valuable-labels"><strong>{name}</strong><span>{victim}</span>{corporation && <span>{corporation}</span>}</span>
    </Link>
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

export function HomePage() {
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(50);
  const [valuableTab, setValuableTab] = useState<ValuableTab>('kills');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [liveStatus, setLiveStatus] = useState<StreamStatus>('connecting');
  const [kills, setKills] = useState<KillSummary[]>([]);
  const [top, setTop] = useState<Top10Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cursor, setCursor] = useState<string | undefined>();
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const dateWindow = selectedDate ? { from: `${selectedDate}T00:00:00Z`, to: `${selectedDate}T23:59:59Z` } : {};
    const [killsResult, topResult] = await Promise.allSettled([
      fetchKills({ ...dateWindow, limit, before: cursor, type: filter === 'all' ? undefined : filter }),
      fetchTop10(selectedDate || undefined),
    ]);
    if (killsResult.status === 'fulfilled') {
      setKills(killsResult.value.data);
      setNextCursor(killsResult.value.pagination.cursor ? String(killsResult.value.pagination.cursor) : null);
      setHasMore(killsResult.value.pagination.hasMore);
    } else setError(killsResult.reason instanceof Error ? killsResult.reason.message : String(killsResult.reason));
    if (topResult.status === 'fulfilled') setTop(topResult.value);
    setLoading(false);
  }, [filter, limit, cursor, selectedDate]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => startStream({
    protocol: 'native',
    onEvent: (event) => {
      if (cursor || selectedDate || filter !== 'all') return;
      const next = streamKill(event);
      if (!next) return;
      setKills((current) => [next, ...current.filter((kill) => kill.killmail_id !== next.killmail_id)].slice(0, limit));
      void fetchKill(String(next.killmail_id)).then((detail) => {
        setKills((current) => current.map((kill) => kill.killmail_id === next.killmail_id ? detailToSummary(detail, kill) : kill));
      }).catch(() => {});
    },
    onStatus: setLiveStatus,
  }), [cursor, selectedDate, filter, limit]);

  const structureIds = useMemo(() => new Set(kills.filter((kill) => /structure|citadel|fortizar|raitaru|azbel|ath/i.test(kill.ship_group_name || '')).map((kill) => kill.ship_type_id)), [kills]);
  const nameIds = useMemo(() => [
    ...kills.flatMap((kill) => [
      kill.victim_character_name ? null : kill.victim_character_id,
      kill.victim_corporation_name ? null : kill.victim_corporation_id,
      kill.victim_alliance_name ? null : kill.victim_alliance_id,
      kill.victim_faction_id,
      kill.ship_name ? null : kill.ship_type_id,
      kill.solar_system_name ? null : kill.solar_system_id,
      kill.region_name ? null : kill.region_id,
    ]),
    ...(top?.topValue || []).map((kill) => kill.shipID),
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
  const topBoxes = useMemo(() => homeTopBoxes.map((box) => ({ ...box, entries: rankTop(top, box.kind, names, box.limit) ?? (kills.length ? rankKills(kills, box.kind, names, box.limit) : []) })), [kills, names, top]);
  const valuable = top?.topValue || [];
  const visibleValuable = valuableTab === 'kills' ? valuable : valuable.filter((kill) => valuableTab === 'ships' ? !structureIds.has(kill.shipID) : structureIds.has(kill.shipID));
  const dayHeading = selectedDate ? dayLabel(selectedDate) : kills[0] ? dayLabel(kills[0].killmail_time) : 'Latest';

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
        <div className="valuable-tabs" role="tablist" aria-label="Most valuable kills">
          {(['kills', 'ships', 'structures'] as ValuableTab[]).map((tab) => <button key={tab} type="button" role="tab" aria-selected={valuableTab === tab} className={`valuable-tab${valuableTab === tab ? ' active' : ''}`} onClick={() => setValuableTab(tab)}><span className="tab-long">Most Valuable {tab === 'kills' ? 'Kills' : tab === 'ships' ? 'Ships' : 'Structures'}</span><span className="tab-short">{tab === 'kills' ? 'Kills' : tab === 'ships' ? 'Ships' : 'Structures'}</span></button>)}
        </div>
        <div id="valuable-panel" role="tabpanel">
          {visibleValuable.length ? <div className="valuable-grid">{visibleValuable.slice(0, 8).map((kill) => <ValuableCard key={kill.killID} kill={kill} summary={kills.find((item) => item.killmail_id === kill.killID)} names={names} />)}</div> : <p className="valuable-empty">Nothing in the last 7d</p>}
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
        <aside className="home-top-list" aria-label="Top pilots and places">{topBoxes.map((box) => <TopRankCard key={box.kind} title={box.title} entries={box.entries} />)}</aside>
      </div>
    </div>
  );
}
