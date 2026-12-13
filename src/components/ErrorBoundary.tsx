import React from 'react';
import { Crown, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#08120E] text-stone-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#101C16] border border-amber-500/30 p-6 text-center space-y-4">
            <Crown className="w-10 h-10 text-amber-400 mx-auto" />
            <h1 className="font-display text-xl font-bold text-amber-100">
              Something Went Wrong
            </h1>
            <p className="text-xs text-stone-300 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-11 px-5 rounded-xl bg-amber-500 text-stone-950 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-amber-400 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload ROYAL LUDO</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
