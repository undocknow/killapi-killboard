import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import './reference/site.css';
import './reference/kill-detail.css';
import './kill-detail-hierarchy.css';
import './battle.css';
import './ktop.css';
import './typography.css';

createRoot(document.getElementById('root')!).render(<App />);
