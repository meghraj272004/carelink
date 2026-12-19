import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred while rendering CareLink.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('CareLink ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] dark:bg-[#0B1D2A] p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#102B42] border border-[#E5EAF0] dark:border-[#1E3A52] rounded-2xl p-8">
            <h1 className="text-xl font-bold text-[#102B42] dark:text-white mb-2">
              Unable to load this view
            </h1>
            <p className="text-sm text-[#5B6B7F] dark:text-slate-300 mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#0D9488] text-white hover:bg-[#0F766E] transition-colors whitespace-nowrap"
            >
              Reload CareLink
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
