import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      error,
    };
  }

  componentDidCatch(error, info) {
    console.error('SmartLedgerAI UI crashed:', error, info);
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-white">
        <div className="w-full max-w-xl rounded-xl border border-rose-500/25 bg-rose-500/10 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-rose-200" />
            <div>
              <h1 className="text-xl font-semibold">
                SmartLedgerAI could not render this screen
              </h1>
              <p className="mt-2 text-sm leading-6 text-rose-100/80">
                Refresh after the dev server finishes rebuilding. If it keeps
                happening, check the browser console for this message:
              </p>
              <pre className="mt-4 max-h-44 overflow-auto rounded-lg bg-zinc-950 p-3 text-xs text-rose-100">
                {this.state.error?.message || String(this.state.error)}
              </pre>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-rose-200 px-4 py-2 font-semibold text-zinc-950"
              >
                <RefreshCw className="h-4 w-4" />
                Reload app
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
