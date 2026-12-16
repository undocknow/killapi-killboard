import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, RefreshCw, Skull, TrendingUp } from 'lucide-react';
import { fetchKills, fetchTop10 } from '../api';
import { formatIsk, formatNumber } from '../format';
import type { KillSummary, Top10Response } from '../types';
import { KillsTable, TopKills } from '../components/KillsTable';
import { LiveStream } from '../components/LiveStream';

const filters = [
  ['all', 'All kills'],
  ['solo', 'Solo'],
  ['npc', 'NPC'],
  ['big', 'Big ISK'],
  ['highsec', 'Highsec'],
  ['lowsec', 'Lowsec'],
  ['nullsec', 'Nullsec'],
  ['wspace', 'W-space'],
];

export function HomePage() {
  const [filter, setFilter] = useState('all');
  const [kills, setKills] = useState<KillSummary[]>([]);
  const [top, setTop] = useState<Top10Response | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [killsResult, topResult] = await Promise.allSettled([
      fetchKills({ limit: 50, type: filter === 'all' ? undefined : filter }),
      fetchTop10(),
    ]);
    if (killsResult.status === 'fulfilled') {
      setKills(killsResult.value.data);
    } else {
      setError(killsResult.reason instanceof Error ? killsResult.reason.message : String(killsResult.reason));
    }
    if (topResult.status === 'fulfilled') setTop(topResult.value);
    setLoading(false);
  }, [filter]);

  useEffect(() => { void load(); }, [load]);
  const totalValue = kills.reduce((sum, kill) => sum + kill.total_value, 0);

  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">NEW EDEN / THE KILLBOARD</span>
          <h1>New Eden.<br /><em>Loss by loss.</em></h1>
          <p>Track the ships, pilots, and places that make New Eden dangerous. A fast, frontend-only view over your killapi archive.</p>
          <div className="hero-actions"><Link className="button button-primary" to="/kills">Explore killmails <ArrowUpRight size={16} /></Link><a className="button button-secondary" href="#live">Watch live <span className="live-dot" /></a></div>
          <div className="hero-metrics"><div><span>Latest window</span><strong>{formatNumber(kills.length)} <small>killmails</small></strong></div><div><span>Visible value</span><strong>{formatIsk(totalValue)}</strong></div><div><span>Top hour</span><strong>{formatNumber(top?.sampleSize)} <small>events</small></strong></div></div>
        </div>
        <div className="hero-visual" aria-label="Killboard telemetry" role="img"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="hero-core"><Skull size={24} /><span>KILLBOARD</span><small>ARCHIVE / LIVE</small></div><div className="hero-marker marker-one">01</div><div className="hero-marker marker-two">02</div><div className="hero-marker marker-three">03</div><div className="hero-caption"><span className="live-dot" /> STORE / SEARCH / STREAM <span>LIVE</span></div></div>
      </section>

      <div className="home-layout">
        <div className="main-column">
          <section className="panel kills-panel">
            <div className="panel-heading"><div><span className="eyebrow">ARCHIVE</span><h2>Latest kills</h2></div><button className="icon-button" type="button" onClick={() => void load()} aria-label="Refresh kills"><RefreshCw size={16} /></button></div>
            <div className="filter-tabs" role="tablist" aria-label="Kill filters">{filters.map(([value, label]) => <button className={filter === value ? 'active' : ''} role="tab" aria-selected={filter === value} key={value} onClick={() => setFilter(value)}>{label}</button>)}</div>
            <KillsTable kills={kills} loading={loading} error={error} compact />
            <div className="panel-footer"><Link className="text-link" to="/kills">View all killmails <ChevronRight size={15} /></Link><span className="muted">Showing the latest {kills.length} records</span></div>
          </section>
        </div>
        <aside className="side-column">
          <LiveStream />
          <section className="panel top-panel"><div className="panel-heading"><div><span className="eyebrow">ROLLING HOUR</span><h2><TrendingUp size={18} /> Top kills</h2></div><Link className="text-link" to="/kills?type=big">Big ISK <ArrowUpRight size={14} /></Link></div><TopKills kills={top?.topValue || []} /></section>
        </aside>
      </div>
    </div>
  );
}
