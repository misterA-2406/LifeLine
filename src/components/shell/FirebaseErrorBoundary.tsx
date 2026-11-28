import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F4EE] text-[#14191F] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFFFF] border border-[#F0B4AE] rounded-2xl p-6 space-y-4">
            <h1 className="font-display text-lg font-bold text-[#B42318]">
              Runtime Recovery Required
            </h1>
            <p className="text-xs text-[#525D69] leading-relaxed">
              Lifeline Hybrid caught an unexpected runtime or Firebase permission error. Your local IndexedDB triage records remain safely persisted.
            </p>
            <pre className="p-3 rounded-xl bg-[#F6F4EE] border border-[#DDD7CA] text-[11px] font-mono text-[#14191F] overflow-x-auto whitespace-pre-wrap">
              {this.state.errorMessage}
            </pre>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0E5A50] text-white font-semibold text-xs hover:bg-[#0B4941] cursor-pointer"
            >
              Return to Field Operations
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
