import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { cleanFreshParam, installPreloadErrorRecovery } from './utils/chunkRecovery.js';
import './styles.css';

// If we just recovered from a stale chunk via a cache-busted reload, tidy
// the URL back up. And if Vite reports a failed chunk preload anywhere,
// recover with the same one-shot fresh reload instead of an error screen.
cleanFreshParam();
installPreloadErrorRecovery();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
