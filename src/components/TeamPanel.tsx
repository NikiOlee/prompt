import { UserCheck, UserMinus } from 'lucide-react';
import { t } from '../i18n';
import type { Locale, UserProfile, UserRole } from '../types';
import { formatAccountIdentifier, formatDateShort, getRoleKey } from '../utils';

interface TeamPanelProps {
  locale: Locale;
  currentUid: string;
  members: UserProfile[];
  emailMap: Record<string, string>;
  loading: boolean;
  busyUid: string | null;
  onChangeRole: (member: UserProfile, nextRole: Exclude<UserRole, 'chief'>) => Promise<void>;
}

export function TeamPanel({
  locale,
  currentUid,
  members,
  emailMap,
  loading,
  busyUid,
  onChangeRole,
}: TeamPanelProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-wide text-[#ECEFF4]">
          {t('teamHeading', locale)}
        </h1>
        <p className="text-sm text-[#9AA3AE] mt-1 max-w-2xl">
          {t('teamSub', locale)}
        </p>
      </div>

      <div className="bg-[#24282E] border border-[#343942] rounded-[4px] overflow-x-auto">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-8 bg-[#2C3138] rounded-[2px]" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9AA3AE]">
            {t('teamEmpty', locale)}
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#343942] bg-[#1E2126] text-xs font-semibold text-[#9AA3AE]">
                <th className="py-3 px-4">{t('teamColUser', locale)}</th>
                <th className="py-3 px-4">{t('teamColAccount', locale)}</th>
                <th className="py-3 px-4">{t('teamColRole', locale)}</th>
                <th className="py-3 px-4">{t('teamColJoined', locale)}</th>
                <th className="py-3 px-4 text-right">{t('teamColAction', locale)}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#343942] text-sm">
              {members.map((member) => {
                const isSelf = member.uid === currentUid;
                const isPrompter = member.role === 'prompter';
                const isChief = member.role === 'chief';
                const isBusy = busyUid === member.uid;
                return (
                  <tr key={member.uid} className="hover:bg-[#282D34] transition-colors">
                    <td className="py-3 px-4 font-semibold text-[#ECEFF4]">
                      <span>{member.displayName}</span>
                      {isSelf && (
                        <span className="ml-2 text-xs font-normal text-[#7D8794]">
                          ({t('teamSelfLabel', locale)})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#9AA3AE]">
                      {emailMap[member.uid]
                        ? formatAccountIdentifier(emailMap[member.uid])
                        : t('teamEmailHidden', locale)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          isChief
                            ? 'text-[#E08E26]'
                            : isPrompter
                              ? 'text-[#3DA86D]'
                              : 'text-[#9AA3AE]'
                        }
                      >
                        {t(getRoleKey(member.role), locale)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-[#9AA3AE]">
                      {formatDateShort(member.createdAt, locale)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isChief || isSelf ? (
                        <span className="text-xs text-[#7D8794]">—</span>
                      ) : isPrompter ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void onChangeRole(member, 'member')}
                          className="h-8 px-3 bg-[#181A1D] border border-[#343942] hover:border-[#D9534F] hover:text-[#E87A76] text-[#D8DEE9] text-xs font-medium rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('actionDemote', locale)}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void onChangeRole(member, 'prompter')}
                          className="h-8 px-3 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] text-[#181A1D] text-xs font-semibold rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('actionPromote', locale)}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
