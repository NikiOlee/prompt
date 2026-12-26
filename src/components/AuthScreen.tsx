import { useState, type FormEvent } from 'react';
import { CheckSquare, LogIn, ShieldCheck, Users } from 'lucide-react';
import { t } from '../i18n';
import { LIMITS, type Locale } from '../types';

interface AuthScreenProps {
  locale: Locale;
  onToggleLocale: () => void;
  mode: 'signin' | 'onboarding';
  defaultName?: string;
  busy: boolean;
  error: string | null;
  onGoogleSignIn: () => void;
  onCompleteOnboarding: (displayName: string) => void;
  onSignOut: () => void;
}

export function AuthScreen({
  locale,
  onToggleLocale,
  mode,
  defaultName = '',
  busy,
  error,
  onGoogleSignIn,
  onCompleteOnboarding,
  onSignOut,
}: AuthScreenProps) {
  const [nameInput, setNameInput] = useState(defaultName);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmitName = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (cleaned.length < LIMITS.DISPLAY_NAME_MIN || cleaned.length > LIMITS.DISPLAY_NAME_MAX) {
      setValidationError(t('validationDisplayName', locale));
      return;
    }
    setValidationError(null);
    onCompleteOnboarding(cleaned);
  };

  return (
    <div className="min-h-screen bg-[#181A1D] text-[#ECEFF4] flex flex-col">
      <header className="h-16 border-b border-[#343942] bg-[#1E2126] px-6 lg:px-10 flex items-center justify-between gap-8">
        <span className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4] whitespace-nowrap shrink-0">
          {t('appName', locale)}
        </span>
        <button
          type="button"
          onClick={onToggleLocale}
          aria-label={t('langLabel', locale)}
          className="px-3 py-1.5 text-xs font-mono font-semibold text-[#ECEFF4] bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {t('langToggle', locale)}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 border border-[#343942] bg-[#24282E] rounded-[4px] overflow-hidden">
          <div className="lg:col-span-7 p-8 lg:p-10 border-b lg:border-b-0 lg:border-r border-[#343942] flex flex-col justify-between gap-8">
            <div>
              <h1 className="font-display text-4xl lg:text-[42px] font-bold leading-tight tracking-wide text-[#ECEFF4] text-balance mb-4">
                {t('appName', locale)}
              </h1>
              <p className="text-[15px] text-[#9AA3AE] leading-relaxed max-w-xl">
                {t('authLead', locale)}
              </p>
            </div>

            <div className="space-y-4 pt-6 border-t border-[#343942]">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#E08E26] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm text-[#D8DEE9] leading-relaxed">
                  {t('authPointChief', locale)}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <CheckSquare className="w-5 h-5 text-[#E08E26] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm text-[#D8DEE9] leading-relaxed">
                  {t('authPointPrompter', locale)}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-8 lg:p-10 bg-[#1E2126] flex flex-col justify-center">
            {mode === 'signin' ? (
              <div>
                <h2 className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4] mb-2">
                  {t('authTitle', locale)}
                </h2>
                <p className="text-sm text-[#9AA3AE] mb-6 leading-relaxed">
                  {t('appSubtitle', locale)}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 px-3 py-2.5 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={busy}
                  className="w-full h-11 px-4 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-50 disabled:cursor-not-allowed text-[#181A1D] font-semibold text-sm rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{busy ? t('authSigningIn', locale) : t('actionSignIn', locale)}</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitName} noValidate>
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-[#E08E26]" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4]">
                    {t('onboardingTitle', locale)}
                  </h2>
                </div>
                <p className="text-sm text-[#9AA3AE] mb-6 leading-relaxed">
                  {t('onboardingDesc', locale)}
                </p>

                <label
                  htmlFor="onboarding-name"
                  className="block text-xs font-semibold text-[#D8DEE9] mb-1.5"
                >
                  {t('fieldDisplayName', locale)}
                </label>
                <input
                  id="onboarding-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  placeholder={t('fieldDisplayNamePlaceholder', locale)}
                  autoFocus
                  className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#6B7480] mb-1.5 outline-none"
                />
                <div className="flex items-center justify-between text-xs text-[#7D8794] mb-4">
                  <span>{t('fieldDisplayNameHint', locale)}</span>
                  <span className="font-mono tabular-nums">
                    {nameInput.trim().length}/{LIMITS.DISPLAY_NAME_MAX}
                  </span>
                </div>

                {(validationError || error) && (
                  <div
                    role="alert"
                    className="mb-4 px-3 py-2.5 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
                  >
                    {validationError || error}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 h-10 px-4 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-50 disabled:cursor-not-allowed text-[#181A1D] font-semibold text-sm rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t('actionCompleteSetup', locale)}
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    disabled={busy}
                    className="h-10 px-4 bg-[#24282E] border border-[#343942] hover:border-[#525A66] text-[#D8DEE9] text-sm font-medium rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t('actionSignOut', locale)}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
