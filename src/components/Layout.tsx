import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, ExternalLink, House, Search, Settings2, X } from 'lucide-react';
import { getApiBase, setApiBase } from '../api';

function ApiSettings({ onClose }: { onClose: () => void }) {
  const [value, setValue] = useState(getApiBase());
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      setApiBase(value);
      onClose();
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Invalid URL');
    }
  };
  return (
    <div className="modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="settings-heading"><div><span className="eyebrow">CONNECTION</span><h2 id="settings-title">API settings</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label="Close settings"><X size={18} /></button></div>
        <p>All requests go directly from your browser to this killapi instance. No backend is bundled with this frontend.</p>
        <form onSubmit={submit}>
          <label className="field-label">Base URL<input type="url" value={value} onChange={(event) => setValue(event.target.value)} required placeholder="https://killapi.example.com" /></label>
          {error && <p className="inline-error">{error}</p>}
          <button className="button button-primary" type="submit">Save and reload</button>
        </form>
        <small className="settings-note">The URL is stored in this browser’s localStorage. Public read APIs do not require a token.</small>
      </section>
    </div>
  );
}

export function Layout() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/"><House size={17} /><span>WinterCo Killboard<small>EVE Online killboard</small></span></Link>
          <nav className="site-nav" aria-label="Main navigation"><NavLink to="/" end>Home</NavLink><NavLink to="/kills">Kills</NavLink><NavLink to="/kills?type=big">Top</NavLink><NavLink to="/search">Search</NavLink></nav>
          <form className="global-search" onSubmit={submit}><Search size={15} /><input aria-label="Search systems, ships, and regions" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search…" /><kbd>/</kbd></form>
          <a className="api-link" href="https://github.com/undocknow/killapi" target="_blank" rel="noreferrer">API Docs <ExternalLink size={12} /></a>
          <button className="icon-button" type="button" onClick={() => setSettingsOpen(true)} aria-label="API settings"><Settings2 size={17} /></button>
        </div>
      </header>
      <main className="page-content"><Outlet /></main>
      <footer className="site-footer"><span><Activity size={13} /> WinterCo Killboard / frontend-only</span><span>API <code>{getApiBase()}</code><a href="https://github.com/undocknow/killapi" target="_blank" rel="noreferrer" aria-label="killapi repository"><ExternalLink size={13} /></a></span></footer>
      {settingsOpen && <ApiSettings onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
