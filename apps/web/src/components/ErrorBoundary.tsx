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
      <div className="min-h-screen bg-[#151515] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-[8px] border border-white/20 bg-[#1e1e1e] p-6 space-y-4 text-center shadow-2xl">
          <h1 className="font-display text-2xl uppercase text-white">Something went wrong</h1>
          <p className="text-sm text-[#c5c5c5]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center rounded-[5px] bg-[#00a800] hover:bg-[#00c400] px-5 py-2.5 text-sm font-bold uppercase text-white cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}
