import { useState, type FormEvent } from 'react';
import {
  CheckSquare,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { t } from '../i18n';
import { LIMITS, type Locale } from '../types';
import { normalizeLoginToEmail } from '../utils';

interface AuthScreenProps {
  locale: Locale;
  onToggleLocale: () => void;
  mode: 'signin' | 'onboarding';
  defaultName?: string;
  busy: boolean;
  error: string | null;
  onClearError: () => void;
  onGoogleSignIn: () => void;
  onPasswordSignIn: (email: string, password: string) => void;
  onPasswordRegister: (email: string, password: string, displayName: string) => void;
  onCompleteOnboarding: (displayName: string) => void;
  onSignOut: () => void;
}

type AuthTab = 'password' | 'google';
type PasswordMode = 'login' | 'register';

export function AuthScreen({
  locale,
  onToggleLocale,
  mode,
  defaultName = '',
  busy,
  error,
  onClearError,
  onGoogleSignIn,
  onPasswordSignIn,
  onPasswordRegister,
  onCompleteOnboarding,
  onSignOut,
}: AuthScreenProps) {
  const [authTab, setAuthTab] = useState<AuthTab>('password');
  const [passwordMode, setPasswordMode] = useState<PasswordMode>('login');
  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [nameInput, setNameInput] = useState(defaultName);
  const [validationError, setValidationError] = useState<string | null>(null);

  const switchTab = (next: AuthTab) => {
    setAuthTab(next);
    setValidationError(null);
    onClearError();
  };

  const switchPasswordMode = (next: PasswordMode) => {
    setPasswordMode(next);
    setValidationError(null);
    onClearError();
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    const email = normalizeLoginToEmail(loginInput);
    if (!email) {
      setValidationError(t('authValidationLogin', locale));
      return;
    }
    if (passwordInput.length < LIMITS.PASSWORD_MIN) {
      setValidationError(t('authValidationPassword', locale));
      return;
    }
    if (passwordMode === 'register') {
      const cleanedName = nameInput.trim();
      if (
        cleanedName.length < LIMITS.DISPLAY_NAME_MIN ||
        cleanedName.length > LIMITS.DISPLAY_NAME_MAX
      ) {
        setValidationError(t('validationDisplayName', locale));
        return;
      }
      setValidationError(null);
      onPasswordRegister(email, passwordInput, cleanedName);
      return;
    }
    setValidationError(null);
    onPasswordSignIn(email, passwordInput);
  };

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

  const shownError = validationError || error;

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
          <div className="lg:col-span-6 p-8 lg:p-10 border-b lg:border-b-0 lg:border-r border-[#343942] flex flex-col justify-between gap-8">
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

          <div className="lg:col-span-6 p-8 lg:p-10 bg-[#1E2126] flex flex-col justify-center">
            {mode === 'signin' ? (
              <div>
                <h2 className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4] mb-4">
                  {t('authTitle', locale)}
                </h2>

                {/* Method Switcher: Login & Password | Google */}
                <div
                  className="grid grid-cols-2 gap-1 p-1 bg-[#181A1D] border border-[#343942] rounded-[2px] mb-5"
                  role="tablist"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'password'}
                    onClick={() => switchTab('password')}
                    className={`h-8 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      authTab === 'password'
                        ? 'bg-[#E08E26] text-[#181A1D]'
                        : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                    }`}
                  >
                    {t('authTabPassword', locale)}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authTab === 'google'}
                    onClick={() => switchTab('google')}
                    className={`h-8 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      authTab === 'google'
                        ? 'bg-[#E08E26] text-[#181A1D]'
                        : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                    }`}
                  >
                    {t('authTabGoogle', locale)}
                  </button>
                </div>

                {authTab === 'password' ? (
                  <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
                    {/* Login | Register sub-toggle */}
                    <div className="flex items-center gap-4 border-b border-[#343942] pb-2 text-xs">
                      <button
                        type="button"
                        onClick={() => switchPasswordMode('login')}
                        className={`font-semibold pb-1 border-b-2 -mb-[9px] transition-colors cursor-pointer ${
                          passwordMode === 'login'
                            ? 'text-[#E08E26] border-[#E08E26]'
                            : 'text-[#9AA3AE] border-transparent hover:text-[#ECEFF4]'
                        }`}
                      >
                        {t('authSubLogin', locale)}
                      </button>
                      <button
                        type="button"
                        onClick={() => switchPasswordMode('register')}
                        className={`font-semibold pb-1 border-b-2 -mb-[9px] transition-colors cursor-pointer ${
                          passwordMode === 'register'
                            ? 'text-[#E08E26] border-[#E08E26]'
                            : 'text-[#9AA3AE] border-transparent hover:text-[#ECEFF4]'
                        }`}
                      >
                        {t('authSubRegister', locale)}
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-login"
                        className="block text-xs font-semibold text-[#D8DEE9] mb-1.5"
                      >
                        {t('authFieldLogin', locale)}
                      </label>
                      <input
                        id="auth-login"
                        type="text"
                        autoComplete="username"
                        value={loginInput}
                        onChange={(e) => setLoginInput(e.target.value)}
                        placeholder={t('authFieldLoginPlaceholder', locale)}
                        className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#6B7480] outline-none"
                      />
                      <p className="mt-1 text-[11px] text-[#7D8794]">
                        {t('authFieldLoginHint', locale)}
                      </p>
                    </div>

                    {passwordMode === 'register' && (
                      <div>
                        <label
                          htmlFor="auth-display-name"
                          className="block text-xs font-semibold text-[#D8DEE9] mb-1.5"
                        >
                          {t('fieldDisplayName', locale)}
                        </label>
                        <input
                          id="auth-display-name"
                          type="text"
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          maxLength={LIMITS.DISPLAY_NAME_MAX}
                          placeholder={t('fieldDisplayNamePlaceholder', locale)}
                          className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#6B7480] outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-semibold text-[#D8DEE9] mb-1.5"
                      >
                        {t('authFieldPassword', locale)}
                      </label>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={
                            passwordMode === 'register' ? 'new-password' : 'current-password'
                          }
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder={t('authFieldPasswordPlaceholder', locale)}
                          className="w-full h-10 pl-3 pr-10 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#6B7480] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword
                              ? t('authHidePassword', locale)
                              : t('authShowPassword', locale)
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#9AA3AE] hover:text-[#ECEFF4] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {shownError && (
                      <div
                        role="alert"
                        className="px-3 py-2.5 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3] leading-relaxed"
                      >
                        {shownError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-11 px-4 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-50 disabled:cursor-not-allowed text-[#181A1D] font-semibold text-sm rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      {passwordMode === 'register' ? (
                        <>
                          <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {busy ? t('authRegistering', locale) : t('authActionRegister', locale)}
                          </span>
                        </>
                      ) : (
                        <>
                          <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {busy ? t('authSigningIn', locale) : t('authActionLogin', locale)}
                          </span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-[#9AA3AE] leading-relaxed">
                      {t('authGoogleNote', locale)}
                    </p>

                    {shownError && (
                      <div
                        role="alert"
                        className="px-3 py-2.5 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
                      >
                        {shownError}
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
                )}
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

                {shownError && (
                  <div
                    role="alert"
                    className="mb-4 px-3 py-2.5 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
                  >
                    {shownError}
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
