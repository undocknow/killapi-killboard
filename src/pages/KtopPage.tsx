import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowLeft, RefreshCw, Server, Wifi, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchFeedStatus, fetchQueueStatus, fetchSearchStatus, fetchStoreStatus } from '../api';
import { formatNumber } from '../format';
import { EmptyState, Loading } from '../components/PageState';
import type { FeedStatus, QueueLane, QueueStatus, SearchStatus, StoreStatus } from '../types';

const POLL_INTERVAL_MS = 5000;
const MAX_POINTS = 60;

interface Snapshot {
  store: StoreStatus | null;
  search: SearchStatus | null;
  feed: FeedStatus | null;
  queue: QueueStatus | null;
}

const INITIAL_SNAPSHOT: Snapshot = { store: null, search: null, feed: null, queue: null };

function reasonText(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

function numberValue(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : formatNumber(value);
}

function decimalValue(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : value.toLocaleString(undefined, { maximumFractionDigits: 1 });
}

function ageValue(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}m`;
}

function Sparkline({ data, color = '#67c3ff' }: { data: number[]; color?: string }) {
  const width = 160;
  const height = 38;
  if (!data.length) return <svg className="ktop-sparkline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((value, index) => `${(index / Math.max(data.length - 1, 1)) * width},${height - 4 - ((value - min) / range) * (height - 8)}`).join(' ');
  return <svg className="ktop-sparkline" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Recent trend" style={{ color }}>
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function MetricCard({ title, value, hint, series, color }: { title: string; value: string; hint?: string; series?: number[]; color?: string }) {
  return <div className="ktop-card"><div className="ktop-card-title">{title}</div><div className="ktop-card-body"><strong className="ktop-card-value">{value}</strong>{series && <Sparkline data={series} color={color} />}</div>{hint && <div className="ktop-card-hint">{hint}</div>}</div>;
}

function MetricGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="ktop-group"><h2 className="ktop-group-title">{title}</h2><div className="ktop-columns">{children}</div></section>;
}

function ServiceRow({ name, role, online, primary, secondary }: { name: string; role: string; online: boolean; primary: string; secondary: string }) {
  return <div className="ktop-server-row"><span className="ktop-server-host">{name}</span><span className="ktop-server-role">{role}</span><span className={`ktop-service-state ${online ? 'is-online' : 'is-offline'}`}>{online ? 'Online' : 'Offline'}</span><span>{primary}</span><span>{secondary}</span></div>;
}

function LaneMetric({ lane, history }: { lane: QueueLane; history: number[] }) {
  return <MetricCard title={`Lane ${lane.lane}`} value={numberValue(lane.depth)} hint={`Oldest ${ageValue(lane.oldest_age_seconds)}`} series={history} />;
}

export function KtopPage() {
  const [snapshot, setSnapshot] = useState<Snapshot>(INITIAL_SNAPSHOT);
  const [history, setHistory] = useState<Record<string, number[]>>({});
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    const results = await Promise.allSettled([
      fetchStoreStatus(),
      fetchSearchStatus(),
      fetchFeedStatus(),
      fetchQueueStatus(),
    ]);
    const [store, search, feed, queue] = results;
    setSnapshot((current) => ({
      store: store.status === 'fulfilled' ? store.value : current.store,
      search: search.status === 'fulfilled' ? search.value : current.search,
      feed: feed.status === 'fulfilled' ? feed.value : current.feed,
      queue: queue.status === 'fulfilled' ? queue.value : current.queue,
    }));
    const nextErrors = results.flatMap((result, index) => result.status === 'rejected' ? [`${['Store', 'Search', 'Feed', 'Queue'][index]}: ${reasonText(result.reason)}`] : []);
    setErrors(nextErrors);
    if (results.some((result) => result.status === 'fulfilled')) setUpdatedAt(Date.now());
  }, []);

  useEffect(() => {
    let active = true;
    void load().finally(() => { if (active) setLoading(false); });
    const timer = window.setInterval(() => { void load(); }, POLL_INTERVAL_MS);
    return () => { active = false; window.clearInterval(timer); };
  }, [load]);

  useEffect(() => {
    const values: Record<string, number | undefined> = {
      records: snapshot.store?.records,
      docs: snapshot.search?.docs,
      clients: snapshot.feed?.clients,
      pending: snapshot.queue?.pending,
      storeLag: snapshot.store?.lag_seconds,
      searchLag: snapshot.search?.lag_events,
      total: snapshot.queue?.esi?.total.remaining,
      untrusted: snapshot.queue?.esi?.untrusted.remaining,
      peer: snapshot.queue?.esi?.peer.remaining,
    };
    setHistory((current) => {
      const next = { ...current };
      for (const [key, value] of Object.entries(values)) {
        if (value === undefined) continue;
        next[key] = [...(next[key] || []), value].slice(-MAX_POINTS);
      }
      return next;
    });
  }, [snapshot]);

  if (loading) return <div className="page-view ktop-page"><Loading label="Loading service telemetry…" /></div>;
  const hasData = Boolean(snapshot.store || snapshot.search || snapshot.feed || snapshot.queue);
  const stale = updatedAt === null || Date.now() - updatedAt > 15000;
  const connection = !hasData || stale ? 'Disconnected' : errors.length ? 'Partial' : 'Live';
  const store = snapshot.store;
  const search = snapshot.search;
  const feed = snapshot.feed;
  const queue = snapshot.queue;
  const lanes = queue?.lanes || [];
  const budget = queue?.esi;
  return <div className="page-view ktop-page">
    <Link className="back-link" to="/"><ArrowLeft size={15} />Back to overview</Link>
    <section className="ktop-hero"><div className="ktop-title">kTop</div><div className="ktop-subtitle">Live server status, queues, and telemetry.</div><div className="ktop-controls"><div className="ktop-meta"><span>Last update: {updatedAt ? new Date(updatedAt).toLocaleTimeString() : 'Waiting for first update…'}</span><span className={`ktop-pill ${connection === 'Live' ? 'is-live' : connection === 'Disconnected' ? 'is-offline' : 'is-partial'}`}>{connection === 'Disconnected' ? <WifiOff size={13} /> : <Wifi size={13} />}{connection}</span><button className="ktop-refresh" type="button" onClick={() => { void load(); }} aria-label="Refresh telemetry"><RefreshCw size={14} /></button></div></div></section>
    {!!errors.length && <div className="ktop-error" role="status">{errors.join(' · ')}</div>}
    <section className="ktop-servers" aria-label="Service health"><div className="ktop-server-header"><span>Service</span><span>Role</span><span>State</span><span>Primary</span><span>Secondary</span></div>
      <ServiceRow name="Store" role="raw" online={Boolean(store)} primary={numberValue(store?.records)} secondary={`Lag ${ageValue(store?.lag_seconds)}`} />
      <ServiceRow name="Search" role="index" online={Boolean(search)} primary={numberValue(search?.docs)} secondary={`Lag ${numberValue(search?.lag_events)} events`} />
      <ServiceRow name="Feed" role="sse" online={Boolean(feed)} primary={numberValue(feed?.clients)} secondary={`Head ${numberValue(feed?.latestSeq)}`} />
      <ServiceRow name="Ingest" role="queue" online={Boolean(queue)} primary={numberValue(queue?.pending)} secondary={`${numberValue(queue?.max_pending)} max`} />
    </section>
    <div className="ktop-group-grid">
      <MetricGroup title="Queues"><MetricCard title="Pending killmails" value={numberValue(queue?.pending)} hint={`${numberValue(queue?.max_pending)} maximum`} series={history.pending} color="#f6b26b" />{lanes.map((lane) => <LaneMetric lane={lane} history={history.pending || []} key={lane.lane} />)}</MetricGroup>
      <MetricGroup title="Killmails"><MetricCard title="Raw records" value={numberValue(store?.records)} series={history.records} /><MetricCard title="Max killmail ID" value={numberValue(store?.max_id)} /><MetricCard title="Search documents" value={numberValue(search?.docs)} series={history.docs} /><MetricCard title="Feed clients" value={numberValue(feed?.clients)} series={history.clients} color="#7ce07c" /><MetricCard title="Event head" value={numberValue(feed?.latestSeq)} /></MetricGroup>
      <MetricGroup title="Analytics"><MetricCard title="Store lag" value={ageValue(store?.lag_seconds)} series={history.storeLag} color="#f6b26b" /><MetricCard title="Search lag" value={`${numberValue(search?.lag_events)} events`} series={history.searchLag} color="#f6b26b" /><MetricCard title="High sequence" value={numberValue(store?.high_seq)} /><MetricCard title="Sealed sequence" value={numberValue(store?.sealed_seq)} /><MetricCard title="Search cursor" value={numberValue(search?.cursor_seq)} /><MetricCard title="Index segments" value={numberValue(search?.segments)} /></MetricGroup>
      <MetricGroup title="Scopes"><MetricCard title="Store ID" value={store?.store_id || '—'} /><MetricCard title="Manifest version" value={numberValue(store?.manifest_version)} /><MetricCard title="Extractor" value={search?.extractor || '—'} /><MetricCard title="Poll interval" value={`${POLL_INTERVAL_MS / 1000}s`} /><MetricCard title="Queue capacity" value={numberValue(queue?.max_pending)} /></MetricGroup>
    </div>
    <section className="ktop-esi-buckets"><h2 className="ktop-group-title">ESI outbound calls · token budget</h2>{budget ? <div className="ktop-esi-grid"><MetricCard title="Total" value={`${decimalValue(budget.total.remaining)} / ${decimalValue(budget.total.capacity)}`} hint="remaining tokens" series={history.total} /><MetricCard title="Untrusted" value={`${decimalValue(budget.untrusted.remaining)} / ${decimalValue(budget.untrusted.capacity)}`} hint="remaining tokens" series={history.untrusted} color="#c89bff" /><MetricCard title="Peer" value={`${decimalValue(budget.peer.remaining)} / ${decimalValue(budget.peer.capacity)}`} hint="remaining tokens" series={history.peer} color="#7ce07c" /></div> : <div className="ktop-empty">No ESI token budget reported.</div>}</section>
    {!hasData && <EmptyState title="No telemetry available" body="Check the store, search, feed, and ingest endpoints." />}
    <p className="ktop-footnote"><Server size={14} /> Polling every {POLL_INTERVAL_MS / 1000}s · Missing values remain unavailable rather than being reported as zero.</p><Activity size={14} />
  </div>;
}
