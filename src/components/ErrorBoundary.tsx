import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#041613] px-6 text-center text-slate-100">
          <div className="max-w-md rounded-2xl border border-emerald-200/15 bg-[#09211C] p-6 shadow-xl">
            <h1 className="text-lg font-semibold text-white">Tampilan Mengalami Gangguan</h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[42px] rounded-xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#071F1A] hover:bg-[#E5C453]"
            >
              Muat Ulang Layar
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
