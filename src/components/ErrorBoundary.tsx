import React from 'react';
import { t } from '../i18n';
import type { Locale } from '../types';

interface Props {
  locale: Locale;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Unhandled UI Error:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#181A1D] text-[#ECEFF4] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#24282E] border border-[#343942] rounded-[4px] p-6">
            <h1 className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4] mb-2">
              {t('errorTitle', this.props.locale)}
            </h1>
            <p className="text-sm text-[#9AA3AE] mb-5 leading-relaxed">
              {t('errorBoundaryDesc', this.props.locale)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] text-[#181A1D] font-semibold text-sm rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('actionReload', this.props.locale)}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
