import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected UI error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('React ErrorBoundary caught:', error.message, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen bg-white text-ink flex items-center justify-center p-6">
        <div className="w-full max-w-md border border-ink bg-white p-6 space-y-4 text-center shadow-[6px_6px_0_#0A0A0A]">
          <h1 className="font-display text-2xl text-ink">Something went wrong</h1>
          <p className="text-sm text-ink/70">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center bg-hot hover:bg-hot px-5 py-2.5 text-sm font-bold text-ink cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}
