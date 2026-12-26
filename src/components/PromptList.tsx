import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { t } from '../i18n';
import {
  LIMITS,
  type Locale,
  type PromptAttachment,
  type PromptTask,
  type UserProfile,
} from '../types';
import {
  downloadMarkdownFile,
  formatBytes,
  formatDateTime,
  getCategoryKey,
  getPriorityKey,
} from '../utils';
import { ImageLightbox, type LightboxImageItem } from './ImageLightbox';
import { PromptPreview } from './PromptPreview';

interface PromptListProps {
  locale: Locale;
  profile: UserProfile;
  prompts: PromptTask[];
  promptersCount: number;
  loading: boolean;
  busyId: string | null;
  attachmentsMap: Record<string, PromptAttachment[]>;
  loadingAttachmentsId: string | null;
  onLoadAttachments: (promptId: string) => Promise<void>;
  onOpenNew: () => void;
  onEdit: (prompt: PromptTask) => void;
  onToggleStatus: (prompt: PromptTask) => Promise<void>;
  onRejectPrompt: (prompt: PromptTask, reason: string) => Promise<void>;
  onPublishDraft: (prompt: PromptTask) => Promise<void>;
  onMoveToDraft: (prompt: PromptTask) => Promise<void>;
  onSaveChiefNote: (prompt: PromptTask, note: string) => Promise<void>;
  onDelete: (prompt: PromptTask) => Promise<void>;
}

type StatusFilter = 'all' | 'pending' | 'done' | 'rejected' | 'draft';

export function PromptList({
  locale,
  profile,
  prompts,
  promptersCount,
  loading,
  busyId,
  attachmentsMap,
  loadingAttachmentsId,
  onLoadAttachments,
  onOpenNew,
  onEdit,
  onToggleStatus,
  onRejectPrompt,
  onPublishDraft,
  onMoveToDraft,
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
  const [rejectOpenId, setRejectOpenId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [expandedImages, setExpandedImages] = useState<Record<string, boolean>>({});
  const [lightboxState, setLightboxState] = useState<{
    items: LightboxImageItem[];
    index: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyPrompt = async (prompt: PromptTask) => {
    const fullText = prompt.title.trim()
      ? `${prompt.title.trim()}\n\n${prompt.content}`
      : prompt.content;
    let ok = false;
    try {
      await navigator.clipboard.writeText(fullText);
      ok = true;
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = fullText;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        ok = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedId(prompt.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((prev) => (prev === prompt.id ? null : prev));
        copyTimerRef.current = null;
      }, 1800);
    }
  };

  const toggleImages = (promptId: string) => {
    const nextOpen = !expandedImages[promptId];
    setExpandedImages((prev) => ({ ...prev, [promptId]: nextOpen }));
    if (nextOpen && !attachmentsMap[promptId]) {
      void onLoadAttachments(promptId);
    }
  };

  const stats = useMemo(() => {
    const drafts = prompts.filter((p) => p.status === 'draft').length;
    const done = prompts.filter((p) => p.status === 'done').length;
    const pending = prompts.filter((p) => p.status === 'pending').length;
    const rejected = prompts.filter((p) => p.status === 'rejected').length;
    return {
      total: pending + done + rejected,
      drafts,
      pending,
      done,
      rejected,
    };
  }, [prompts]);

  const authors = useMemo(() => {
    const map = new Map<string, string>();
    prompts.forEach((p) => {
      if (p.status !== 'draft' && !map.has(p.authorId)) {
        map.set(p.authorId, p.authorName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [prompts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prompts.filter((p) => {
      if (statusFilter === 'all') {
        if (p.status === 'draft') return false;
      } else if (p.status !== statusFilter) {
        return false;
      }
      if (isChief && statusFilter !== 'draft' && authorFilter !== 'all' && p.authorId !== authorFilter) {
        return false;
      }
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
    setRejectOpenId(null);
    setRejectError(null);
    if (noteOpenId === prompt.id) {
      setNoteOpenId(null);
      setNoteError(null);
      return;
    }
    setNoteOpenId(prompt.id);
    setNoteDraft(prompt.chiefNote || '');
    setNoteError(null);
  };

  const openRejectEditor = (prompt: PromptTask) => {
    setNoteOpenId(null);
    setNoteError(null);
    if (rejectOpenId === prompt.id) {
      setRejectOpenId(null);
      setRejectError(null);
      return;
    }
    setRejectOpenId(prompt.id);
    setRejectReason(prompt.chiefNote || '');
    setRejectError(null);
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

  const handleConfirmReject = async (prompt: PromptTask) => {
    const cleaned = rejectReason.trim();
    if (cleaned.length > LIMITS.CHIEF_NOTE_MAX) {
      setRejectError(t('validationNote', locale));
      return;
    }
    setRejectError(null);
    await onRejectPrompt(prompt, cleaned);
    setRejectOpenId(null);
    setRejectReason('');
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

      {/* KPI Strip */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-3 ${isChief ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} bg-[#24282E] border border-[#343942] rounded-[4px] divide-y lg:divide-y-0 lg:divide-x divide-[#343942]`}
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
        <div className="px-5 py-4 border-l border-[#343942] lg:border-l-0">
          <div className="text-xs text-[#9AA3AE] mb-1">{t('statRejected', locale)}</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#E87A76]">
            {stats.rejected}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs text-[#9AA3AE] mb-1">{t('statDrafts', locale)}</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#D8DEE9]">
            {stats.drafts}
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
          className="inline-flex items-center p-1 bg-[#24282E] border border-[#343942] rounded-[3px] shrink-0 overflow-x-auto"
          role="tablist"
        >
          {(['all', 'pending', 'done', 'rejected', 'draft'] as StatusFilter[]).map((key) => {
            const labelKey =
              key === 'all'
                ? 'filterAll'
                : key === 'pending'
                  ? 'filterPending'
                  : key === 'done'
                    ? 'filterDone'
                    : key === 'rejected'
                      ? 'filterRejected'
                      : 'filterDrafts';
            const active = statusFilter === key;
            const badgeCount =
              key === 'draft' ? stats.drafts : key === 'rejected' ? stats.rejected : 0;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  active
                    ? key === 'rejected'
                      ? 'bg-[#D9534F] text-[#181A1D]'
                      : 'bg-[#E08E26] text-[#181A1D]'
                    : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                }`}
              >
                <span>{t(labelKey, locale)}</span>
                {badgeCount > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-[#181A1D]/80' : 'text-[#7D8794]'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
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

        {isChief && statusFilter !== 'draft' && authors.length > 0 && (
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
            const isDraft = prompt.status === 'draft';
            const isDone = prompt.status === 'done';
            const isRejected = prompt.status === 'rejected';
            const isClosed = isDone || isRejected;
            const isOwn = prompt.authorId === profile.uid;
            const isBusy = busyId === prompt.id;
            const canEditOrDelete =
              (isChief && !isDraft) || (isOwn && (isDraft || !isClosed));
            const isNoteOpen = noteOpenId === prompt.id;
            const isRejectOpen = rejectOpenId === prompt.id;
            const isConfirmDelete = confirmDeleteId === prompt.id;

            return (
              <article
                key={prompt.id}
                className={`p-5 transition-colors ${
                  isDone
                    ? 'bg-[#1E2227]'
                    : isRejected
                      ? 'bg-[#231D1E]'
                      : isDraft
                        ? 'bg-[#20242A]'
                        : 'hover:bg-[#282D34]'
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Status Icon / Checkmark Toggle */}
                  {isDraft ? (
                    <div
                      className="mt-0.5 w-6 h-6 shrink-0 rounded-[2px] border bg-[#181A1D] border-[#525A66] text-[#9AA3AE] flex items-center justify-center"
                      title={t('statusDraft', locale)}
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  ) : isChief ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onToggleStatus(prompt)}
                      aria-label={isDone ? t('actionReopen', locale) : t('actionMarkDone', locale)}
                      title={isDone ? t('actionReopen', locale) : t('actionMarkDone', locale)}
                      className={`mt-0.5 w-6 h-6 shrink-0 rounded-[2px] border flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                        isDone
                          ? 'bg-[#3DA86D] border-[#3DA86D] text-[#181A1D] hover:bg-[#4BB87C]'
                          : isRejected
                            ? 'bg-[#D9534F] border-[#D9534F] text-[#181A1D] hover:bg-[#E56864]'
                            : 'bg-[#181A1D] border-[#525A66] text-transparent hover:border-[#E08E26]'
                      }`}
                    >
                      {isRejected ? (
                        <X className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                      ) : (
                        <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <div
                      className={`mt-0.5 w-6 h-6 shrink-0 rounded-[2px] border flex items-center justify-center ${
                        isDone
                          ? 'bg-[#3DA86D]/18 border-[#3DA86D]/60 text-[#3DA86D]'
                          : isRejected
                            ? 'bg-[#D9534F]/18 border-[#D9534F]/60 text-[#E87A76]'
                            : 'bg-[#181A1D] border-[#525A66] text-[#E08E26]'
                      }`}
                      title={
                        isDone
                          ? t('statusDone', locale)
                          : isRejected
                            ? t('statusRejected', locale)
                            : t('statusPending', locale)
                      }
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      ) : isRejected ? (
                        <X className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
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
                          isClosed
                            ? 'text-[#9AA3AE] line-through decoration-[#525A66]'
                            : 'text-[#ECEFF4]'
                        }`}
                      >
                        {prompt.title}
                      </h3>

                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isDone
                            ? 'text-[#3DA86D]'
                            : isRejected
                              ? 'text-[#E87A76]'
                              : isDraft
                                ? 'text-[#9AA3AE]'
                                : 'text-[#E08E26]'
                        }`}
                      >
                        {isDone
                          ? t('statusDone', locale)
                          : isRejected
                            ? t('statusRejected', locale)
                            : isDraft
                              ? t('statusDraft', locale)
                              : t('statusPending', locale)}
                      </span>
                    </div>

                    {/* Body */}
                    {prompt.content.trim() && (
                      <div className="mb-3">
                        <PromptPreview
                          content={prompt.content}
                          locale={locale}
                          compact
                          muted={isClosed}
                        />
                      </div>
                    )}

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
                        {formatDateTime(prompt.updatedAt ?? prompt.createdAt, locale)}
                      </span>
                      {isDone && prompt.completedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#3DA86D] font-mono tabular-nums">
                            {t('labelDoneAt', locale)}: {formatDateTime(prompt.completedAt, locale)}
                          </span>
                        </>
                      )}
                      {isRejected && prompt.completedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E87A76] font-mono tabular-nums">
                            {t('labelRejectedAt', locale)}: {formatDateTime(prompt.completedAt, locale)}
                          </span>
                        </>
                      )}
                      {!isChief && isClosed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#7D8794]">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            {isRejected
                              ? t('labelLockedRejected', locale)
                              : t('labelLockedDone', locale)}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Lazy-loaded Image Attachments */}
                    {(prompt.attachmentCount ?? 0) > 0 && (
                      <div className="mt-3 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => toggleImages(prompt.id)}
                          className={`h-7 px-2.5 text-xs font-medium rounded-[2px] border transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            expandedImages[prompt.id]
                              ? 'bg-[#24282E] border-[#E08E26] text-[#E08E26]'
                              : 'bg-[#181A1D] border-[#343942] text-[#D8DEE9] hover:border-[#E08E26] hover:text-[#E08E26]'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {expandedImages[prompt.id]
                              ? t('attachHideImages', locale)
                              : `${t('attachShowImages', locale)} (${prompt.attachmentCount})`}
                          </span>
                        </button>

                        {expandedImages[prompt.id] && (
                          <div>
                            {loadingAttachmentsId === prompt.id && !attachmentsMap[prompt.id] ? (
                              <div className="inline-flex items-center gap-2 text-xs text-[#9AA3AE] py-2">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E08E26]" aria-hidden="true" />
                                <span>{t('attachLoading', locale)}</span>
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 max-w-3xl">
                                {(attachmentsMap[prompt.id] ?? []).map((img, idx, arr) => (
                                  <button
                                    key={img.id}
                                    type="button"
                                    onClick={() =>
                                      setLightboxState({
                                        items: arr,
                                        index: idx,
                                      })
                                    }
                                    className="group text-left bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] rounded-[2px] overflow-hidden transition-colors cursor-pointer"
                                    title={img.name}
                                  >
                                    <div className="aspect-[4/3] bg-[#121417] overflow-hidden">
                                      <img
                                        src={img.dataUrl}
                                        alt={img.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <div className="px-1.5 py-1 border-t border-[#343942] flex items-center justify-between gap-1 text-[10px] text-[#9AA3AE]">
                                      <span className="truncate">{img.name}</span>
                                      <span className="font-mono tabular-nums shrink-0 text-[#7D8794]">
                                        {formatBytes(img.sizeBytes)}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Existing Chief Note */}
                    {!isDraft && prompt.chiefNote && !isNoteOpen && !isRejectOpen && (
                      <div
                        className={`mt-3 px-3 py-2 bg-[#181A1D] border rounded-[2px] text-xs text-[#D8DEE9] max-w-3xl ${
                          isRejected ? 'border-[#D9534F]/50' : 'border-[#343942]'
                        }`}
                      >
                        <span
                          className={`font-semibold mr-2 ${
                            isRejected ? 'text-[#E87A76]' : 'text-[#E08E26]'
                          }`}
                        >
                          {t('labelChiefNotePrefix', locale)}:
                        </span>
                        <span className="whitespace-pre-wrap">{prompt.chiefNote}</span>
                      </div>
                    )}

                    {/* Inline Reject Reason Box */}
                    {isChief && !isDraft && isRejectOpen && (
                      <div className="mt-3 p-3 bg-[#181A1D] border border-[#D9534F]/60 rounded-[2px] max-w-2xl space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor={`reject-${prompt.id}`}
                            className="text-xs font-semibold text-[#F2B5B3]"
                          >
                            {t('labelRejectReason', locale)}
                          </label>
                          <span className="text-xs font-mono tabular-nums text-[#7D8794]">
                            {rejectReason.trim().length}/{LIMITS.CHIEF_NOTE_MAX}
                          </span>
                        </div>
                        <textarea
                          id={`reject-${prompt.id}`}
                          rows={2}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          maxLength={LIMITS.CHIEF_NOTE_MAX}
                          placeholder={t('labelRejectPlaceholder', locale)}
                          autoFocus
                          className="w-full px-2.5 py-2 bg-[#24282E] border border-[#343942] focus:border-[#D9534F] rounded-[2px] text-xs text-[#ECEFF4] placeholder-[#6B7480] outline-none resize-y"
                        />
                        {rejectError && (
                          <div className="text-xs text-[#F2B5B3]">{rejectError}</div>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleConfirmReject(prompt)}
                            className="h-8 px-3 bg-[#D9534F] hover:bg-[#E56864] disabled:opacity-50 text-[#181A1D] text-xs font-semibold rounded-[2px] cursor-pointer whitespace-nowrap"
                          >
                            {t('actionConfirmReject', locale)}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectOpenId(null)}
                            className="h-8 px-3 bg-[#24282E] border border-[#343942] hover:border-[#525A66] text-[#D8DEE9] text-xs font-medium rounded-[2px] cursor-pointer whitespace-nowrap"
                          >
                            {t('actionCancel', locale)}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Inline Chief Note Editor */}
                    {isChief && !isDraft && isNoteOpen && (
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
                          rows={3}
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
                    <div className="mt-3 pt-2.5 border-t border-[#343942]/70 flex flex-wrap items-center gap-2">
                      {isDraft && isOwn && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onEdit(prompt)}
                            className="h-7 px-2.5 text-xs font-semibold text-[#181A1D] bg-[#E08E26] hover:bg-[#F09D34] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('editorContinueWriting', locale)}</span>
                          </button>
                          {prompt.title.trim().length >= LIMITS.TITLE_MIN &&
                            prompt.content.trim().length >= LIMITS.CONTENT_MIN && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void onPublishDraft(prompt)}
                                className="h-7 px-2.5 text-xs font-medium text-[#D8DEE9] bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                              >
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t('editorPublishDraft', locale)}</span>
                              </button>
                            )}
                        </>
                      )}

                      {!isDraft && isChief && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onToggleStatus(prompt)}
                            className="h-7 px-2.5 text-xs font-medium text-[#D8DEE9] bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                          >
                            {isClosed ? t('actionReopen', locale) : t('actionMarkDone', locale)}
                          </button>
                          {!isRejected && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openRejectEditor(prompt)}
                              className="h-7 px-2.5 text-xs font-medium text-[#E87A76] bg-[#181A1D] border border-[#D9534F]/50 hover:bg-[#D9534F]/15 hover:border-[#D9534F] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('actionReject', locale)}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openNoteEditor(prompt)}
                            className="h-7 px-2.5 text-xs font-medium text-[#9AA3AE] hover:text-[#ECEFF4] bg-transparent border border-transparent hover:border-[#343942] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('actionAddNote', locale)}</span>
                          </button>
                        </>
                      )}

                      {!isDraft && isOwn && !isClosed && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void onMoveToDraft(prompt)}
                          className="h-7 px-2.5 text-xs font-medium text-[#9AA3AE] hover:text-[#ECEFF4] bg-transparent border border-transparent hover:border-[#343942] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('editorMoveToDraft', locale)}</span>
                        </button>
                      )}

                      {!isDraft && canEditOrDelete && (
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

                      <button
                        type="button"
                        onClick={() => void handleCopyPrompt(prompt)}
                        title={t('actionCopyPromptTitle', locale)}
                        aria-label={t('actionCopyPromptTitle', locale)}
                        className={`h-7 px-2.5 text-xs font-medium bg-transparent border border-transparent rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          copiedId === prompt.id
                            ? 'text-[#3DA86D] border-[#3DA86D]/50 bg-[#3DA86D]/10'
                            : 'text-[#9AA3AE] hover:text-[#ECEFF4] hover:border-[#343942]'
                        }`}
                      >
                        {copiedId === prompt.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('editorToolCopied', locale)}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('actionCopyPrompt', locale)}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadMarkdownFile(prompt.title, prompt.content)}
                        title={t('editorDownloadFile', locale)}
                        className="h-7 px-2.5 text-xs font-medium text-[#9AA3AE] hover:text-[#ECEFF4] bg-transparent border border-transparent hover:border-[#343942] rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">.md</span>
                      </button>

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
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {lightboxState && (
        <ImageLightbox
          locale={locale}
          items={lightboxState.items}
          index={lightboxState.index}
          onIndexChange={(nextIndex) =>
            setLightboxState((prev) => (prev ? { ...prev, index: nextIndex } : null))
          }
          onClose={() => setLightboxState(null)}
        />
      )}
    </div>
  );
}
