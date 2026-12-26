import type { Timestamp } from 'firebase/firestore';
import type { DictKey } from './i18n';
import type { Locale, PromptCategory, PromptPriority, UserRole } from './types';

export function formatDateTime(ts: Timestamp | null | undefined, locale: Locale): string {
  if (!ts) return '—';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}

export function formatDateShort(ts: Timestamp | null | undefined, locale: Locale): string {
  if (!ts) return '—';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '—';
  }
}

export function getCategoryKey(category: PromptCategory): DictKey {
  switch (category) {
    case 'gameplay':
      return 'catGameplay';
    case 'ui':
      return 'catUi';
    case 'audio':
      return 'catAudio';
    case 'balance':
      return 'catBalance';
    case 'l10n':
      return 'catL10n';
    default:
      return 'catOther';
  }
}

export function getPriorityKey(priority: PromptPriority): DictKey {
  switch (priority) {
    case 'low':
      return 'prioLow';
    case 'urgent':
      return 'prioUrgent';
    default:
      return 'prioNormal';
  }
}

export function getRoleKey(role: UserRole): DictKey {
  switch (role) {
    case 'chief':
      return 'roleChief';
    case 'prompter':
      return 'rolePrompter';
    default:
      return 'roleMember';
  }
}
