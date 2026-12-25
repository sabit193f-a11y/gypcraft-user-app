import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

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
    let message = 'Something went wrong while loading your store data.';
    if (error?.message) {
      const lower = error.message.toLowerCase();
      if (lower.includes('missing or insufficient permissions')) {
        message = 'Your account does not have permission for this action.';
      } else if (lower.includes('quota exceeded')) {
        message = 'Daily database limit reached. Please try again tomorrow.';
      } else if (lower.includes('offline')) {
        message = 'You appear to be offline. Reconnect and try again.';
      } else if (!error.message.trim().startsWith('{')) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5DDD0] rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#F7F1E3] text-[#9A6B1C] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-semibold text-[#1A241E]">
              Unable to load view
            </h1>
            <p className="text-sm text-[#5A665F] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#133024] transition-colors min-h-[44px]"
            >
              <RefreshCw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
