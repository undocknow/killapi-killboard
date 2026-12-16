import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { KillsPage } from './pages/KillsPage';
import { SearchPage } from './pages/SearchPage';
import { KillmailPage } from './pages/KillmailPage';
import { EntityPage } from './pages/EntityPage';
import { KtopPage } from './pages/KtopPage';
import { BattlePage } from './pages/BattlePage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="kills" element={<KillsPage />} />
          <Route path="killmail/:id" element={<KillmailPage />} />
          <Route path="battle/:id" element={<BattlePage />} />
          <Route path="ktop" element={<KtopPage />} />
          <Route path="entity/:kind/:id" element={<EntityPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="*" element={<div className="page-view not-found"><span className="eyebrow">404 / LOST SIGNAL</span><h1>Nothing here.</h1><p>The requested page does not exist in this killboard.</p><Link className="button button-primary" to="/">Back to overview</Link></div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
