import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, RefreshCw } from 'lucide-react';
import { fetchKills, fetchTop10 } from '../api';
import { characterImage, entityImage, formatIsk, formatNumber, shipRender } from '../format';
import type { KillSummary, Top10Response, TopKill } from '../types';
import { KillsTable } from '../components/KillsTable';
import { LiveStream } from '../components/LiveStream';

const filters = [
  ['all', 'All'], ['solo', 'Solo'], ['npc', 'NPC'], ['big', 'Big ISK'],
  ['highsec', 'High'], ['lowsec', 'Low'], ['nullsec', 'Null'], ['wspace', 'W-Space'],
];

type ValuableTab = 'kills' | 'ships' | 'structures';

interface RankEntry {
  id: number;
  name: string;
  count: number;
  image?: string;
  href: string;
}

function rankKills(kills: KillSummary[], kind: 'character' | 'corporation'): RankEntry[] {
  const entries = new Map<number, RankEntry>();
  for (const kill of kills) {
    const id = kind === 'character' ? kill.victim_character_id : kill.victim_corporation_id;
    if (!id) continue;
    const name = kind === 'character'
      ? kill.victim_character_name || `Character ${id}`
      : kill.victim_corporation_name || `Corporation ${id}`;
    const current = entries.get(id) || {
      id,
      name,
      count: 0,
      image: kind === 'character' ? characterImage(id, 32) : entityImage(kind, id, 32),
      href: `/entity/${kind}/${id}`,
    };
    current.count += 1;
    entries.set(id, current);
  }
  return [...entries.values()].sort((a, b) => b.count - a.count || a.id - b.id).slice(0, 8);
}

function TopRankCard({ title, entries }: { title: string; entries: RankEntry[] }) {
  return (
    <section className="panel rank-card">
      <h2>{title}</h2>
      <div className="rank-list">
        {entries.length ? entries.map((entry, index) => (
          <Link className="rank-entry" to={entry.href} key={entry.id}>
            <span className="rank-index">{index + 1}</span>
            {entry.image && <img src={entry.image} alt="" loading="lazy" />}
            <span className="rank-name">{entry.name}</span>
            <span className="rank-count">{entry.count}</span>
          </Link>
        )) : <div className="rank-empty">No kills found</div>}
      </div>
    </section>
  );
}

function ValuableCard({ kill, summary }: { kill: TopKill; summary?: KillSummary }) {
  const name = summary?.ship_name || kill.victimName || `Ship ${kill.shipID}`;
  const victim = summary?.victim_character_name || kill.victimName || `Ship ${kill.shipID}`;
  const corporation = summary?.victim_corporation_name || (summary?.victim_corporation_id ? `Corporation ${summary.victim_corporation_id}` : '');
  return (
    <Link className="valuable-card" to={`/killmail/${kill.killID}`}>
      <img src={shipRender(kill.shipID, 256)} alt={name} loading="lazy" />
      <span className="valuable-value">{formatIsk(kill.value)}</span>
      <span className="valuable-caption"><strong>{name}</strong><small>{victim}</small>{corporation && <small>{corporation}</small>}</span>
    </Link>
  );
}

export function HomePage() {
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(50);
  const [valuableTab, setValuableTab] = useState<ValuableTab>('kills');
  const [kills, setKills] = useState<KillSummary[]>([]);
  const [top, setTop] = useState<Top10Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [killsResult, topResult] = await Promise.allSettled([
      fetchKills({ limit, type: filter === 'all' ? undefined : filter }),
      fetchTop10(),
    ]);
    if (killsResult.status === 'fulfilled') setKills(killsResult.value.data);
    else setError(killsResult.reason instanceof Error ? killsResult.reason.message : String(killsResult.reason));
    if (topResult.status === 'fulfilled') setTop(topResult.value);
    setLoading(false);
  }, [filter, limit]);

  useEffect(() => { void load(); }, [load]);

  const structureIds = useMemo(() => new Set(kills.filter((kill) => /structure|citadel|fortizar|raitaru|azbel|ath/i.test(kill.ship_group_name || '')).map((kill) => kill.ship_type_id)), [kills]);
  const topCharacters = useMemo(() => rankKills(kills, 'character'), [kills]);
  const topCorporations = useMemo(() => rankKills(kills, 'corporation'), [kills]);
  const valuable = top?.topValue || [];
  const visibleValuable = valuableTab === 'kills'
    ? valuable
    : valuable.filter((kill) => valuableTab === 'ships' ? !structureIds.has(kill.shipID) : structureIds.has(kill.shipID));

  return (
    <div className="home-page">
      <h1 className="sr-only">WinterCo Killboard — EVE Online Killboard</h1>
      <section className="panel valuable-panel">
        <div className="valuable-tabs" role="tablist" aria-label="Most valuable kills">
          {(['kills', 'ships', 'structures'] as ValuableTab[]).map((tab) => (
            <button key={tab} type="button" role="tab" aria-selected={valuableTab === tab} className={valuableTab === tab ? 'active' : ''} onClick={() => setValuableTab(tab)}>
              {tab === 'kills' ? 'Most Valuable Kills' : tab === 'ships' ? 'Most Valuable Ships' : 'Most Valuable Structures'}
            </button>
          ))}
        </div>
        <div className="valuable-grid" role="tabpanel">
          {visibleValuable.length ? visibleValuable.slice(0, 7).map((kill) => <ValuableCard key={kill.killID} kill={kill} summary={kills.find((item) => item.killmail_id === kill.killID)} />) : <p className="valuable-empty">Nothing in this window.</p>}
        </div>
      </section>

      <div className="home-content">
        <aside className="rank-column">
          <TopRankCard title="Top characters" entries={topCharacters} />
          <TopRankCard title="Top corporations" entries={topCorporations} />
          <LiveStream />
        </aside>
        <section className="panel kills-panel">
          <div className="feed-toolbar">
            <div className="feed-limit" aria-label="Kills per page">
              {[10, 25, 50, 100].map((value) => <button type="button" className={limit === value ? 'active' : ''} aria-pressed={limit === value} onClick={() => setLimit(value)} key={value}>{value}</button>)}
            </div>
            <button className="icon-button" type="button" onClick={() => void load()} aria-label="Refresh kills"><RefreshCw size={14} /></button>
            <span className="feed-date">Latest</span>
          </div>
          <div className="filter-tabs" role="tablist" aria-label="Kill filters">
            {filters.map(([value, label]) => <button type="button" role="tab" aria-selected={filter === value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} key={value}>{label}</button>)}
          </div>
          <KillsTable kills={kills} loading={loading} error={error} compact />
          <div className="panel-footer"><Link className="text-link" to="/kills">Advanced Search <ChevronRight size={14} /></Link><span className="muted">Showing {formatNumber(kills.length)} records</span><Link className="text-link" to="/kills?type=big">Big ISK <ArrowUpRight size={13} /></Link></div>
        </section>
      </div>
    </div>
  );
}
