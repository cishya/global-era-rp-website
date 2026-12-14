import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[GlobalEraRP] Unhandled UI render error:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07080b] text-slate-100 flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#0d1017] p-8 text-center shadow-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#f5c518] mb-3">
              Global Era Roleplay
            </p>
            <h1 className="font-display text-2xl font-bold uppercase text-white mb-2">
              Something Interrupted This View
            </h1>
            <p className="text-sm text-slate-400 mb-6">
              An unexpected interface error occurred. Your session and data remain safe on the server.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl bg-[#f5c518] px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#eab308] cursor-pointer"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
