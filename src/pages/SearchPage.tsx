import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Search, Shield, Sparkles } from 'lucide-react';
import { searchUniversal } from '../api';
import { EmptyState, ErrorState, Loading } from '../components/PageState';
import type { SearchResponse, UniversalHit } from '../types';

function hitLink(hit: UniversalHit): string {
  const separator = hit.id.indexOf('_');
  const id = hit.id.slice(separator + 1);
  if (hit.type === 'system') return `/entity/system/${id}`;
  if (hit.type === 'ship') return `/kills?ship_type=${id}`;
  if (hit.type === 'shipgroup') return `/kills?ship_group=${id}`;
  if (hit.type === 'region') return `/kills?region=${id}`;
  if (hit.type === 'constellation') return `/kills?constellation=${id}`;
  return `/kills?item_type=${id}`;
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [value, setValue] = useState(query);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setValue(query);
    if (!query) { setResult(null); setError(''); return; }
    let active = true;
    setLoading(true);
    searchUniversal(query).then((response) => { if (active) setResult(response); }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : String(cause)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value.trim()) setSearchParams({ q: value.trim() });
  };

  return (
    <div className="page-view">
      <div className="page-heading"><div><span className="eyebrow">UNIVERSE / SEARCH</span><h1>Find your place in New Eden</h1><p>Search systems, regions, ships, and items from the local SDE index.</p></div><Shield size={38} className="heading-mark" /></div>
      <form className="universe-search panel" onSubmit={submit}><Search size={20} /><input aria-label="Search the universe" value={value} onChange={(event) => setValue(event.target.value)} placeholder="System, ship, region, item…" autoComplete="off" /><button className="button button-primary" type="submit">Search</button></form>
      {loading ? <Loading label="Searching the SDE…" /> : error ? <ErrorState message={error} /> : result ? (
        <section className="panel search-results"><div className="panel-heading"><div><span className="eyebrow">RESULTS</span><h2>{result.total} matches</h2></div><span className="muted">{result.processingTimeMs} ms</span></div>{result.hits.length ? <div className="hit-grid">{result.hits.map((hit) => <Link className="hit-card" to={hitLink(hit)} key={hit.id}><span className="hit-icon"><Sparkles size={16} /></span><span><strong>{hit.name}</strong><small>{hit.type}</small></span><ArrowUpRight size={16} /></Link>)}</div> : <EmptyState title="No matches" body="Try a different name or search term." />}</section>
      ) : <EmptyState title="Search New Eden" body="Search a system, ship, region, or item to begin." />}
    </div>
  );
}
