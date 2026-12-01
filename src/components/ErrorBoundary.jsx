import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Surfaced in the console for debugging; no telemetry leaves the device.
    console.error('NeuroAtlas crashed:', error, info?.componentStack);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback(this.state.error)
          : this.props.fallback;
      }
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#04070d] p-8 text-center">
          <div className="max-w-md rounded-3xl border border-white/10 bg-white/5 p-8">
            <h1 className="text-xl font-black uppercase tracking-wide">Lab offline</h1>
            <p className="mt-3 text-sm text-white/60">
              NeuroAtlas hit an unrecoverable error. Reloading usually clears it.
            </p>
            <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-black/60 p-3 text-left text-[10px] text-rose-300">
              {String(this.state.error?.message ?? this.state.error)}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="focus-ring mt-5 w-full rounded-2xl bg-cyan-500 py-3 text-xs font-black uppercase tracking-widest text-slate-950 transition-colors hover:bg-cyan-400"
            >
              Reload lab
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
