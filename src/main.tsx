import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { seed } from './db/seed';
import { db } from './db/db';
import { recomputeAllPrs } from './lib/workout';
import { setupPwa } from './pwa';

// Test hook for automated browser checks only (?e2e in the URL).
if (location.search.includes('e2e')) Object.assign(window, { ascend: { db, recomputeAllPrs } });

// Ask the browser to keep our storage even under disk pressure.
void navigator.storage?.persist?.().catch(() => {});

setupPwa();
seed()
  .catch((e) => console.error('Seed failed', e))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
