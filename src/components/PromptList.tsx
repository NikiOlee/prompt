import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { t } from '../i18n';
import {
  LIMITS,
  type Locale,
  type PromptTask,
  type UserProfile,
} from '../types';
import { formatDateTime, getCategoryKey, getPriorityKey } from '../utils';
import { PromptPreview } from './PromptPreview';

interface PromptListProps {
  locale: Locale;
  profile: UserProfile;
  prompts: PromptTask[];
  promptersCount: number;
  loading: boolean;
  busyId: string | null;
  onOpenNew: () => void;
  onEdit: (prompt: PromptTask) => void;
  onToggleStatus: (prompt: PromptTask) => Promise<void>;
  onSaveChiefNote: (prompt: PromptTask, note: string) => Promise<void>;
  onDelete: (prompt: PromptTask) => Promise<void>;
}

type StatusFilter = 'all' | 'pending' | 'done';

export function PromptList({
  locale,
  profile,
  prompts,
  promptersCount,
  loading,
  busyId,
  onOpenNew,
  onEdit,
  onToggleStatus,
  onSaveChiefNote,
  onDelete,
}: PromptListProps) {
  const isChief = profile.role === 'chief';
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteOpenId, setNoteOpenId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = prompts.length;
    const done = prompts.filter((p) => p.status === 'done').length;
    return {
      total,
      done,
      pending: total - done,
    };
  }, [prompts]);

  const authors = useMemo(() => {
    const map = new Map<string, string>();
    prompts.forEach((p) => {
      if (!map.has(p.authorId)) {
        map.set(p.authorId, p.authorName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [prompts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prompts.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (isChief && authorFilter !== 'all' && p.authorId !== authorFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.content.toLowerCase().includes(q) &&
        !p.authorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [prompts, statusFilter, authorFilter, searchQuery, isChief]);

  const hasFilters = statusFilter !== 'all' || authorFilter !== 'all' || searchQuery.trim() !== '';

  const openNoteEditor = (prompt: PromptTask) => {
    if (noteOpenId === prompt.id) {
      setNoteOpenId(null);
      setNoteError(null);
      return;
    }
    setNoteOpenId(prompt.id);
    setNoteDraft(prompt.chiefNote || '');
    setNoteError(null);
  };

  const handleSaveNote = async (prompt: PromptTask) => {
    const cleaned = noteDraft.trim();
    if (cleaned.length > LIMITS.CHIEF_NOTE_MAX) {
      setNoteError(t('validationNote', locale));
      return;
    }
    setNoteError(null);
    await onSaveChiefNote(prompt, cleaned);
    setNoteOpenId(null);
  };

  const clearFilters = () => {
    setStatusFilter('all');
    setAuthorFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-wide text-[#ECEFF4]">
            {isChief ? t('queueHeadingChief', locale) : t('queueHeadingPrompter', locale)}
          </h1>
          <p className="text-sm text-[#9AA3AE] mt-1">
            {isChief ? t('queueSubChief', locale) : t('queueSubPrompter', locale)}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNew}
          className="h-10 px-4 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] text-[#181A1D] font-semibold text-sm rounded-[2px] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('actionNewPrompt', locale)}</span>
        </button>
      </div>

      {/* KPI Strip — flat hairline dividers, zero nested cards */}
      <div
        className={`grid grid-cols-2 ${isChief ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} bg-[#24282E] border border-[#343942] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#343942]`}
      >
        <div className="px-5 py-4">
          <div className="text-xs text-[#9AA3AE] mb-1">{t('statTotal', locale)}</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#ECEFF4]">
            {stats.total}
          </div>
        </div>
        <div className="px-5 py-4 border-l border-[#343942] lg:border-l-0">
          <div className="text-xs text-[#9AA3AE] mb-1">{t('statPending', locale)}</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#E08E26]">
            {stats.pending}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-[#9AA3AE] mb-1">{t('statDone', locale)}</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#3DA86D]">
            {stats.done}
          </div>
        </div>
        {isChief && (
          <div className="px-5 py-4 border-l border-[#343942] lg:border-l-0">
            <div className="text-xs text-[#9AA3AE] mb-1">{t('statPrompters', locale)}</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[#ECEFF4]">
              {promptersCount}
            </div>
          </div>
        )}
      </div>

      {/* Toolbar: Segmented Filter + Search + Author Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div
          className="inline-flex items-center p-1 bg-[#24282E] border border-[#343942] rounded-[3px] shrink-0"
          role="tablist"
        >
          {(['all', 'pending', 'done'] as StatusFilter[]).map((key) => {
            const labelKey =
              key === 'all' ? 'filterAll' : key === 'pending' ? 'filterPending' : 'filterDone';
            const active = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#E08E26] text-[#181A1D]'
                    : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                }`}
              >
                {t(labelKey, locale)}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#7D8794] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchPlaceholder', locale)}
            className="w-full h-10 pl-9 pr-3 bg-[#24282E] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#7D8794] outline-none"
          />
        </div>

        {isChief && authors.length > 0 && (
          <select
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            aria-label={t('filterAuthorAll', locale)}
            className="h-10 px-3 bg-[#24282E] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] outline-none cursor-pointer shrink-0"
          >
            <option value="all">{t('filterAuthorAll', locale)}</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Queue List */}
      {loading ? (
        <div className="bg-[#24282E] border border-[#343942] rounded-[4px] divide-y divide-[#343942]">
          {[1, 2, 3].map((n) => (
            <div key={n} className="p-5 animate-pulse space-y-3">
              <div className="h-4 w-1/3 bg-[#2C3138] rounded-[2px]" />
              <div className="h-3 w-3/4 bg-[#2C3138] rounded-[2px]" />
              <div className="h-3 w-1/4 bg-[#2C3138] rounded-[2px]" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#24282E] border border-[#343942] rounded-[4px] p-10 text-center">
          <h2 className="font-display text-2xl font-bold text-[#ECEFF4] mb-2">
            {hasFilters ? t('emptyFilterTitle', locale) : t('emptyQueueTitle', locale)}
          </h2>
          <p className="text-sm text-[#9AA3AE] max-w-md mx-auto mb-5 leading-relaxed">
            {hasFilters
              ? t('emptyFilterDesc', locale)
              : isChief
                ? t('emptyQueueDescChief', locale)
                : t('emptyQueueDescPrompter', locale)}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="h-9 px-4 bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] text-[#ECEFF4] text-sm font-medium rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('actionClearFilters', locale)}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenNew}
              className="h-9 px-4 bg-[#E08E26] hover:bg-[#F09D34] text-[#181A1D] text-sm font-semibold rounded-[2px] transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t('actionNewPrompt', locale)}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-[#24282E] border border-[#343942] rounded-[4px] divide-y divide-[#343942]">
          {filtered.map((prompt) => {
            const isDone = prompt.status === 'done';
            const isBusy = busyId === prompt.id;
            const canEditOrDelete = isChief || (prompt.authorId === profile.uid && !isDone);
            const isNoteOpen = noteOpenId === prompt.id;
            const isConfirmDelete = confirmDeleteId === prompt.id;

            return (
              <article
                key={prompt.id}
                className={`p-5 transition-colors ${isDone ? 'bg-[#1E2227]' : 'hover:bg-[#282D34]'}`}
              >
                <div className="flex items-start gap-4">
                  {/* Checkmark toggle (Chief interactive, Prompter status indicator) */}
                  {isChief ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onToggleStatus(prompt)}
                      aria-label={isDone ? t('actionReopen', locale) : t('actionMarkDone', locale)}
                      title={isDone ? t('actionReopen', locale) : t('actionMarkDone', locale)}
                      className={`mt-0.5 w-6 h-6 shrink-0 rounded-[2px] border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                        isDone
                          ? 'bg-[#3DA86D] border-[#3DA86D] text-[#181A1D] hover:bg-[#4BB87C]'
                          : 'bg-[#181A1D] border-[#525A66] text-transparent hover:border-[#E08E26]'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                    </button>
                  ) : (
                    <div
                      className={`mt-0.5 w-6 h-6 shrink-0 rounded-[2px] border flex items-center justify-center ${
                        isDone
                          ? 'bg-[#3DA86D]/18 border-[#3DA86D]/60 text-[#3DA86D]'
                          : 'bg-[#181A1D] border-[#525A66] text-[#E08E26]'
                      }`}
                      title={isDone ? t('statusDone', locale) : t('statusPending', locale)}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    {/* Title Row */}
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                      <h3
                        className={`text-base font-semibold leading-snug ${
                          isDone ? 'text-[#9AA3AE] line-through decoration-[#525A66]' : 'text-[#ECEFF4]'
                        }`}
                      >
                        {prompt.title}
                      </h3>

                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isDone ? 'text-[#3DA86D]' : 'text-[#E08E26]'
                        }`}
                      >
                        {isDone ? t('statusDone', locale) : t('statusPending', locale)}
                      </span>
                    </div>

                    {/* Body */}
                    <div className="mb-3">
                      <PromptPreview
                        content={prompt.content}
                        locale={locale}
                        compact
                        muted={isDone}
                      />
                    </div>

                    {/* Clean Unboxed Metadata */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9AA3AE]">
                      <span className="font-medium text-[#D8DEE9]">{prompt.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t(getCategoryKey(prompt.category), locale)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          prompt.priority === 'urgent'
                            ? 'text-[#E87A76] font-semibold'
                            : prompt.priority === 'normal'
                              ? 'text-[#E08E26]'
                              : 'text-[#9AA3AE]'
                        }
                      >
                        {t(getPriorityKey(prompt.priority), locale)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateTime(prompt.createdAt, locale)}
                      </span>
                      {isDone && prompt.completedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#3DA86D] font-mono tabular-nums">
                            {t('labelDoneAt', locale)}: {formatDateTime(prompt.completedAt, locale)}
                          </span>
                        </>
                      )}
                      {!isChief && isDone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#7D8794]">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            {t('labelLockedDone', locale)}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Existing Chief Note */}
                    {prompt.chiefNote && !isNoteOpen && (
                      <div className="mt-3 px-3 py-2 bg-[#181A1D] border border-[#343942] rounded-[2px] text-xs text-[#D8DEE9] max-w-3xl">
                        <span className="font-semibold text-[#E08E26] mr-2">
                          {t('labelChiefNotePrefix', locale)}:
                        </span>
                        <span className="whitespace-pre-wrap">{prompt.chiefNote}</span>
                      </div>
                    )}

                    {/* Inline Chief Note Editor */}
                    {isChief && isNoteOpen && (
                      <div className="mt-3 p-3 bg-[#181A1D] border border-[#343942] rounded-[2px] max-w-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor={`note-${prompt.id}`}
                            className="text-xs font-semibold text-[#D8DEE9]"
                          >
                            {t('fieldChiefNote', locale)}
                          </label>
                          <span className="text-xs font-mono tabular-nums text-[#7D8794]">
                            {noteDraft.trim().length}/{LIMITS.CHIEF_NOTE_MAX}
                          </span>
                        </div>
                        <textarea
                          id={`note-${prompt.id}`}
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          maxLength={LIMITS.CHIEF_NOTE_MAX}
                          placeholder={t('fieldChiefNotePlaceholder', locale)}
                          className="w-full px-2.5 py-2 bg-[#24282E] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-xs text-[#ECEFF4] placeholder-[#6B7480] outline-none resize-y"
                        />
                        {noteError && (
                          <div className="text-xs text-[#F2B5B3]">{noteError}</div>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleSaveNote(prompt)}
                            className="h-8 px-3 bg-[#E08E26] hover:bg-[#F09D34] disabled:opacity-50 text-[#181A1D] text-xs font-semibold rounded-[2px] cursor-pointer whitespace-nowrap"
                          >
                            {t('actionSaveNote', locale)}
                          </button>
                          <button
                            type="button"
                            onClick={() => setNoteOpenId(null)}
                            className="h-8 px-3 bg-[#24282E] border border-[#343942] hover:border-[#525A66] text-[#D8DEE9] text-xs font-medium rounded-[2px] cursor-pointer whitespace-nowrap"
                          >
                            {t('actionCancel', locale)}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Action Row */}
                    {(isChief || canEditOrDelete) && (
                      <div className="mt-3 pt-2.5 border-t border-[#343942]/70 flex flex-wrap items-center gap-2">
                        {isChief && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onToggleStatus(prompt)}
                            className="h-7 px-2.5 text-xs font-medium text-[#D8DEE9] bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                          >
                            {isDone ? t('actionReopen', locale) : t('actionMarkDone', locale)}
                          </button>
                        )}
                        {isChief && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openNoteEditor(prompt)}
                            className="h-7 px-2.5 text-xs font-medium text-[#9AA3AE] hover:text-[#ECEFF4] bg-transparent border border-transparent hover:border-[#343942] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('actionAddNote', locale)}</span>
                          </button>
                        )}
                        {canEditOrDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onEdit(prompt)}
                            className="h-7 px-2.5 text-xs font-medium text-[#9AA3AE] hover:text-[#ECEFF4] bg-transparent border border-transparent hover:border-[#343942] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('actionEdit', locale)}</span>
                          </button>
                        )}
                        {canEditOrDelete &&
                          (isConfirmDelete ? (
                            <div className="inline-flex items-center gap-1.5 ml-auto">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  await onDelete(prompt);
                                  setConfirmDeleteId(null);
                                }}
                                className="h-7 px-2.5 text-xs font-semibold text-[#181A1D] bg-[#D9534F] hover:bg-[#E56864] rounded-[2px] cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                {t('actionConfirmDelete', locale)}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-7 px-2.5 text-xs font-medium text-[#D8DEE9] bg-[#181A1D] border border-[#343942] rounded-[2px] cursor-pointer whitespace-nowrap"
                              >
                                {t('actionCancel', locale)}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(prompt.id)}
                              className="h-7 px-2.5 text-xs font-medium text-[#9AA3AE] hover:text-[#E87A76] bg-transparent border border-transparent hover:border-[#D9534F]/50 rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer ml-auto whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('actionDelete', locale)}</span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
