import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('One More Bunk error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-[#f4f1ea] p-6 text-center">
          <div className="max-w-sm rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] p-6 shadow-md">
            <h1 className="font-display text-2xl font-bold text-[#14213d] mb-2">
              Something tripped the bell
            </h1>
            <p className="text-sm text-[#525d73] mb-5">
              Reload the game to reset back to Monday morning.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-semibold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reload game</span>
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
