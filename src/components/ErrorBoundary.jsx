import { Component } from 'react';

// Catches render errors so one broken page never leaves a blank white
// screen. The user gets a plain explanation and a way back.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // Keep the real error in the console for debugging; never show it raw.
    console.error('InstPrint page error:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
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
            <button className="btn primary" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <button
              className="btn"
              onClick={() => {
                window.location.hash = '#/home';
                window.location.reload();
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
