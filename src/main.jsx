import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { cleanFreshParam, installPreloadErrorRecovery } from './utils/chunkRecovery.js';
import { BUILD_VERSION, installUpdateCheck } from './utils/updateCheck.js';
import './styles.css';

// If we just recovered from a stale chunk via a cache-busted reload, tidy
// the URL back up. And if Vite reports a failed chunk preload anywhere,
// recover with the same one-shot fresh reload instead of an error screen.
cleanFreshParam();
installPreloadErrorRecovery();

// Build stamp + auto-update: if a newer build has been deployed, this
// page reloads itself once (never mid-typing / mid-Print), so the one
// permanent link always ends up on the latest version.
document.documentElement.dataset.build = BUILD_VERSION;
installUpdateCheck();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
