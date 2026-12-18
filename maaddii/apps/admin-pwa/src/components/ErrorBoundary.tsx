import React from 'react';

type State = { hasError: boolean; error: Error | null };

export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('UI crash:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 max-w-2xl">
          <div className="card p-6">
            <div className="text-2xl mb-2">💥</div>
            <h1 className="text-lg font-bold text-ink mb-2">Something broke in this page</h1>
            <p className="text-sm text-slate-600 mb-4">
              The rest of the dashboard is still working. Reload to recover, or click below to go home.
            </p>
            <pre className="text-xs bg-slate-100 p-3 rounded overflow-auto max-h-40 mb-4">
              {this.state.error?.message}
            </pre>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={() => location.reload()}>Reload</button>
              <button className="btn-ghost" onClick={() => { location.href = '/'; }}>Go home</button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}