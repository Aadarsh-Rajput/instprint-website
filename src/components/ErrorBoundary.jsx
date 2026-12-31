import { Component } from 'react';
import { forceFreshReload, isChunkLoadError, reloadForFreshBuild } from '../utils/chunkRecovery.js';

// Catches render errors so one broken page never leaves a blank white
// screen. The user gets a plain explanation and a way back.
//
// Chunk-load errors (stale hashed files right after a deployment) are
// recovered automatically with one cache-busted reload; the boundary only
// shows its manual screen if that reload already happened this session,
// so there is never a reload loop.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, recovering: false };
  }

  static getDerivedStateFromError(error) {
    return { failed: true, recovering: isChunkLoadError(error) };
  }

  componentDidCatch(error) {
    // Keep the real error in the console for debugging; never show it raw.
    console.error('InstPrint page error:', error);
    if (isChunkLoadError(error) && !reloadForFreshBuild('boundary')) {
      // Already auto-reloaded once this session: fall back to the manual
      // recovery screen instead of looping.
      this.setState({ recovering: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.state.recovering) {
      return (
        <main className="section narrow">
          <div className="card" role="status">
            <h1>Updating InstPrint…</h1>
            <p className="muted">
              A newer version was just published. Reloading once to load it —
              your saved orders and shops are still there.
            </p>
          </div>
        </main>
      );
    }
    return (
      <main className="section narrow">
        <div className="card">
          <h1>Something went wrong on this page</h1>
          <p className="muted">
            Sorry — this page could not load properly. Your saved orders and
            shops are still there. Please reload the page, or go back to the
            home page and try again.
          </p>
          <div className="hero-actions">
            <button className="btn primary" onClick={() => forceFreshReload('boundary')}>
              Reload page
            </button>
            <button
              className="btn"
              onClick={() => {
                window.location.hash = '#/home';
                forceFreshReload('boundary');
              }}
            >
              Go to home
            </button>
          </div>
        </div>
      </main>
    );
  }
}
