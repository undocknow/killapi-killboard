import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ExternalLink, House, Search } from 'lucide-react';
import { getApiBase } from '../api';

export function Layout() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/"><House size={17} /><span>WinterCo Killboard</span></Link>
          <nav className="site-nav" aria-label="Main navigation"><NavLink to="/" end>Home</NavLink><NavLink to="/kills">Kills</NavLink><NavLink to="/kills?type=big">Top</NavLink><NavLink to="/search">Search</NavLink></nav>
          <form className="global-search" onSubmit={submit}><Search size={15} /><input aria-label="Search systems, ships, and regions" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search…" /><kbd>/</kbd></form>
          <a className="api-link" href="https://github.com/undocknow/killapi" target="_blank" rel="noreferrer">API Docs <ExternalLink size={12} /></a>
        </div>
      </header>
      <main className="page-content"><Outlet /></main>
      <footer className="site-footer"><span>WinterCo Killboard / frontend-only</span><span>API <code>{getApiBase()}</code><a href="https://github.com/undocknow/killapi" target="_blank" rel="noreferrer" aria-label="killapi repository"><ExternalLink size={13} /></a></span></footer>
    </div>
  );
}
