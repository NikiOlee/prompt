import { useEffect, useState, type FormEvent } from 'react';
import { t } from '../i18n';
import { LIMITS, type Locale, type UserProfile } from '../types';
import { formatAccountIdentifier, getRoleKey } from '../utils';

interface ProfilePanelProps {
  locale: Locale;
  profile: UserProfile;
  email: string;
  busy: boolean;
  onUpdateName: (displayName: string) => Promise<void>;
}

export function ProfilePanel({
  locale,
  profile,
  email,
  busy,
  onUpdateName,
}: ProfilePanelProps) {
  const [name, setName] = useState(profile.displayName);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(profile.displayName);
  }, [profile.displayName]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (cleaned.length < LIMITS.DISPLAY_NAME_MIN || cleaned.length > LIMITS.DISPLAY_NAME_MAX) {
      setError(t('validationDisplayName', locale));
      return;
    }
    setError(null);
    if (cleaned === profile.displayName) return;
    await onUpdateName(cleaned);
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-wide text-[#ECEFF4]">
          {t('profileHeading', locale)}
        </h1>
        <p className="text-sm text-[#9AA3AE] mt-1">{t('profileSub', locale)}</p>
      </div>

      <div className="bg-[#24282E] border border-[#343942] rounded-[4px] p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#343942]">
          <div>
            <div className="text-xs text-[#9AA3AE] mb-1">{t('memberCurrentRole', locale)}</div>
            <div
              className={`text-sm font-semibold ${
                profile.role === 'chief'
                  ? 'text-[#E08E26]'
                  : profile.role === 'prompter'
                    ? 'text-[#3DA86D]'
                    : 'text-[#D8DEE9]'
              }`}
            >
              {t(getRoleKey(profile.role), locale)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9AA3AE] mb-1">{t('profileEmailLabel', locale)}</div>
            <div className="text-xs font-mono text-[#D8DEE9] break-all">
              {email ? formatAccountIdentifier(email) : '—'}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="profile-name" className="text-xs font-semibold text-[#D8DEE9]">
                {t('fieldDisplayName', locale)}
              </label>
              <span className="text-xs font-mono tabular-nums text-[#7D8794]">
                {name.trim().length}/{LIMITS.DISPLAY_NAME_MAX}
              </span>
            </div>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="px-3 py-2 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || name.trim() === profile.displayName}
            className="h-9 px-5 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-40 disabled:cursor-not-allowed text-[#181A1D] text-sm font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t('actionSave', locale)}
          </button>
        </form>
      </div>
    </div>
  );
}
