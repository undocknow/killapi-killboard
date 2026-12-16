import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { fetchKills } from '../api';
import { KillsTable } from '../components/KillsTable';
import type { KillListResponse } from '../types';

const initialFilters = { type: '', character: '', corporation: '', alliance: '', system: '', ship_type: '', ship_group: '', region: '' };
const filterLabels = [
  ['', 'All kills'], ['solo', 'Solo'], ['npc', 'NPC'], ['big', 'Big ISK'], ['highsec', 'Highsec'], ['lowsec', 'Lowsec'], ['nullsec', 'Nullsec'], ['wspace', 'W-space'], ['abyssal', 'Abyssal'], ['capitals', 'Capitals'], ['supercarriers', 'Supercarriers'], ['titans', 'Titans'],
];

export function KillsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState<KillListResponse>({ data: [], pagination: { cursor: null, hasMore: false } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchKills(Object.fromEntries(new URLSearchParams(query))).then((response) => {
      if (active) setResult(response);
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : String(cause));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    setSearchParams(params);
  };
  const clear = () => { setFilters(initialFilters); setSearchParams({}); };
  const next = () => {
    if (result.pagination.cursor) {
      const params = new URLSearchParams(query);
      params.set('before', String(result.pagination.cursor));
      setSearchParams(params);
    }
  };
  const update = (key: keyof typeof initialFilters, value: string) => setFilters((current) => ({ ...current, [key]: value }));

  return (
    <div className="page-view">
      <div className="page-heading"><div><span className="eyebrow">ARCHIVE / FILTER</span><h1>Explore killmails</h1><p>Search by involvement, space, ship, or victim. Every result links to the original record.</p></div><Link className="button button-secondary" to="/search"><Search size={15} /> Search universe</Link></div>
      <form className="filter-panel panel" onSubmit={submit}>
        <div className="filter-panel-heading"><SlidersHorizontal size={16} /><span>Filters</span><button className="text-button" type="button" onClick={clear}><RotateCcw size={13} /> Reset</button></div>
        <div className="filter-grid">
          <label className="field-label">Type<select value={filters.type} onChange={(event) => update('type', event.target.value)}>{filterLabels.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="field-label">Character ID<input inputMode="numeric" value={filters.character} onChange={(event) => update('character', event.target.value)} placeholder="e.g. 42" /></label>
          <label className="field-label">Corporation ID<input inputMode="numeric" value={filters.corporation} onChange={(event) => update('corporation', event.target.value)} /></label>
          <label className="field-label">Alliance ID<input inputMode="numeric" value={filters.alliance} onChange={(event) => update('alliance', event.target.value)} /></label>
          <label className="field-label">System ID<input inputMode="numeric" value={filters.system} onChange={(event) => update('system', event.target.value)} /></label>
          <label className="field-label">Ship type ID<input inputMode="numeric" value={filters.ship_type} onChange={(event) => update('ship_type', event.target.value)} /></label>
          <label className="field-label">Ship group ID<input inputMode="numeric" value={filters.ship_group} onChange={(event) => update('ship_group', event.target.value)} /></label>
          <label className="field-label">Region ID<input inputMode="numeric" value={filters.region} onChange={(event) => update('region', event.target.value)} /></label>
        </div>
        <button className="button button-primary" type="submit"><Filter size={15} /> Apply filters</button>
      </form>
      <section className="panel kills-panel"><div className="panel-heading"><div><span className="eyebrow">RESULTS</span><h2>{result.data.length} killmails</h2></div><span className="muted">Newest first</span></div><KillsTable kills={result.data} loading={loading} error={error} /><div className="panel-footer"><span className="muted">{result.pagination.hasMore ? 'More records available' : 'End of this page'}</span><button className="button button-secondary" type="button" onClick={next} disabled={!result.pagination.hasMore}>Next page</button></div></section>
    </div>
  );
}
