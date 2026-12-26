import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Eye,
  FileText,
  Heading2,
  List,
  ListOrdered,
  PencilLine,
  RotateCcw,
  Send,
  Type,
} from 'lucide-react';
import { t } from '../i18n';
import {
  CATEGORIES,
  LIMITS,
  PRIORITIES,
  type Locale,
  type PromptCategory,
  type PromptPriority,
  type PromptTask,
} from '../types';
import { getCategoryKey, getPriorityKey } from '../utils';
import { PromptPreview } from './PromptPreview';

const DRAFT_STORAGE_KEY = 'ironsky_prompt_draft';

interface DraftData {
  title: string;
  content: string;
  category: PromptCategory;
  priority: PromptPriority;
}

interface PromptFormModalProps {
  locale: Locale;
  isOpen: boolean;
  editingPrompt: PromptTask | null;
  busy: boolean;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    content: string;
    category: PromptCategory;
    priority: PromptPriority;
  }) => Promise<void>;
}

function readDraft(): DraftData | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftData>;
    return {
      title: typeof parsed.title === 'string' ? parsed.title : '',
      content: typeof parsed.content === 'string' ? parsed.content : '',
      category:
        typeof parsed.category === 'string' &&
        (CATEGORIES as readonly string[]).includes(parsed.category)
          ? (parsed.category as PromptCategory)
          : 'gameplay',
      priority:
        typeof parsed.priority === 'string' &&
        (PRIORITIES as readonly string[]).includes(parsed.priority)
          ? (parsed.priority as PromptPriority)
          : 'normal',
    };
  } catch {
    return null;
  }
}

function clearDraftStorage(): void {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function PromptFormModal({
  locale,
  isOpen,
  editingPrompt,
  busy,
  onClose,
  onSave,
}: PromptFormModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PromptCategory>('gameplay');
  const [priority, setPriority] = useState<PromptPriority>('normal');
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [mono, setMono] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize state when opened
  useEffect(() => {
    if (!isOpen) return;
    setMode('write');
    setError(null);
    setCopied(false);

    if (editingPrompt) {
      setTitle(editingPrompt.title);
      setContent(editingPrompt.content);
      setCategory(editingPrompt.category);
      setPriority(editingPrompt.priority);
      setHasDraft(false);
    } else {
      const draft = readDraft();
      if (draft && (draft.title.trim() || draft.content.trim())) {
        setTitle(draft.title);
        setContent(draft.content);
        setCategory(draft.category);
        setPriority(draft.priority);
        setHasDraft(true);
      } else {
        setTitle('');
        setContent('');
        setCategory('gameplay');
        setPriority('normal');
        setHasDraft(false);
      }
    }

    const focusTimer = window.setTimeout(() => {
      if (editingPrompt) {
        textareaRef.current?.focus();
      } else {
        titleInputRef.current?.focus();
      }
    }, 30);

    return () => window.clearTimeout(focusTimer);
  }, [isOpen, editingPrompt]);

  // Lock background scroll while full-screen editor is mounted
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Autosave draft for new prompts
  useEffect(() => {
    if (!isOpen || editingPrompt) return;
    const hasText = title.trim().length > 0 || content.trim().length > 0;
    const timer = window.setTimeout(() => {
      if (hasText) {
        try {
          localStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({ title, content, category, priority }),
          );
          setHasDraft(true);
        } catch {
          // ignore storage errors
        }
      } else {
        clearDraftStorage();
        setHasDraft(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingPrompt, title, content, category, priority]);

  const submitForm = useCallback(async () => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (cleanTitle.length < LIMITS.TITLE_MIN || cleanTitle.length > LIMITS.TITLE_MAX) {
      setError(t('validationTitle', locale));
      titleInputRef.current?.focus();
      return;
    }
    if (cleanContent.length < LIMITS.CONTENT_MIN || cleanContent.length > LIMITS.CONTENT_MAX) {
      setError(t('validationContent', locale));
      setMode('write');
      textareaRef.current?.focus();
      return;
    }
    setError(null);
    await onSave({
      title: cleanTitle,
      content: cleanContent,
      category,
      priority,
    });
    if (!editingPrompt) {
      clearDraftStorage();
      setHasDraft(false);
    }
  }, [title, content, category, priority, locale, onSave, editingPrompt]);

  // Global keyboard shortcuts (Escape, Ctrl/Cmd+Enter)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        onClose();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !busy) {
        e.preventDefault();
        void submitForm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busy, onClose, submitForm]);

  const stats = useMemo(() => {
    const trimmedContent = content.trim();
    const words = trimmedContent ? trimmedContent.split(/\s+/).length : 0;
    return {
      titleLen: title.trim().length,
      contentLen: trimmedContent.length,
      rawContentLen: content.length,
      words,
    };
  }, [title, content]);

  const insertAtCursor = (snippet: string, cursorOffset?: number) => {
    setMode('write');
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => (prev + snippet).slice(0, LIMITS.CONTENT_MAX));
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const before = content.slice(0, start);
    const after = content.slice(end);
    const needsLeadingNewline =
      before.length > 0 && !before.endsWith('\n') && snippet.startsWith('\n');
    const finalSnippet = needsLeadingNewline ? snippet : snippet.replace(/^\n/, '');
    const next = (before + finalSnippet + after).slice(0, LIMITS.CONTENT_MAX);
    setContent(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos =
        typeof cursorOffset === 'number'
          ? start + finalSnippet.length - cursorOffset
          : start + finalSnippet.length;
      const safePos = Math.max(0, Math.min(pos, next.length));
      el.setSelectionRange(safePos, safePos);
    });
  };

  const handleInsertTemplate = () => {
    const template = t('editorTemplateText', locale);
    if (!title.trim()) {
      setTitle(t('editorTemplateDefaultTitle', locale));
    }
    setMode('write');
    if (!content.trim()) {
      setContent(template.slice(0, LIMITS.CONTENT_MAX));
    } else {
      const separator = content.endsWith('\n') ? '\n' : '\n\n';
      setContent((content + separator + template).slice(0, LIMITS.CONTENT_MAX));
    }
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleCopy = async () => {
    try {
      const fullText = title.trim() ? `${title.trim()}\n\n${content}` : content;
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleClearDraft = () => {
    setTitle('');
    setContent('');
    setCategory('gameplay');
    setPriority('normal');
    setError(null);
    clearDraftStorage();
    setHasDraft(false);
    titleInputRef.current?.focus();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertAtCursor('  ');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitForm();
  };

  if (!isOpen) return null;

  const contentRatio = Math.min(100, Math.round((stats.contentLen / LIMITS.CONTENT_MAX) * 100));
  const titleRatio = Math.min(100, Math.round((stats.titleLen / LIMITS.TITLE_MAX) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181A1D] text-[#ECEFF4] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-header-title"
    >
      {/* Top Full-Screen Editor Bar */}
      <header className="h-14 shrink-0 border-b border-[#343942] bg-[#1E2126] px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            title={t('editorCloseTitle', locale)}
            aria-label={t('editorCloseTitle', locale)}
            className="h-9 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#D8DEE9] bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('actionCancel', locale)}</span>
          </button>

          <h2
            id="editor-header-title"
            className="font-display text-xl lg:text-2xl font-bold tracking-wide text-[#ECEFF4] truncate"
          >
            {editingPrompt ? t('formEditTitle', locale) : t('formCreateTitle', locale)}
          </h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-2 text-xs font-mono tabular-nums text-[#9AA3AE]">
            <span>
              {stats.words} {t('editorStatsWords', locale)}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                stats.contentLen >= LIMITS.CONTENT_MAX
                  ? 'text-[#E87A76]'
                  : stats.contentLen >= LIMITS.CONTENT_MAX * 0.85
                    ? 'text-[#E08E26]'
                    : 'text-[#9AA3AE]'
              }
            >
              {stats.contentLen}/{LIMITS.CONTENT_MAX} {t('editorStatsChars', locale)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void submitForm()}
            disabled={busy}
            className="h-9 px-4 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-50 disabled:cursor-not-allowed text-[#181A1D] text-sm font-semibold rounded-[2px] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{editingPrompt ? t('actionSave', locale) : t('actionSubmit', locale)}</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Split Workspace */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden"
      >
        {/* Left Writing Canvas */}
        <section className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-[60vh] lg:min-h-0 lg:overflow-hidden">
          {/* Title Input */}
          <div className="px-5 lg:px-10 pt-6 pb-4 border-b border-[#343942] bg-[#181A1D]">
            <input
              ref={titleInputRef}
              id="prompt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={LIMITS.TITLE_MAX}
              placeholder={t('fieldTitlePlaceholder', locale)}
              aria-label={t('fieldTitle', locale)}
              className="w-full bg-transparent font-display text-3xl lg:text-4xl font-bold tracking-wide text-[#ECEFF4] placeholder-[#525A66] outline-none"
            />
            {error && (
              <div
                role="alert"
                className="mt-3 px-3 py-2 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
              >
                {error}
              </div>
            )}
          </div>

          {/* Formatting & Mode Toolbar */}
          <div className="px-4 lg:px-10 py-2 border-b border-[#343942] bg-[#1E2126] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <div
                className="inline-flex items-center p-0.5 bg-[#181A1D] border border-[#343942] rounded-[2px] mr-2"
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'write'}
                  onClick={() => setMode('write')}
                  className={`h-7 px-2.5 text-xs font-semibold rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'write'
                      ? 'bg-[#E08E26] text-[#181A1D]'
                      : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                  }`}
                >
                  <PencilLine className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('editorModeWrite', locale)}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'preview'}
                  onClick={() => setMode('preview')}
                  className={`h-7 px-2.5 text-xs font-semibold rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'preview'
                      ? 'bg-[#E08E26] text-[#181A1D]'
                      : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('editorModePreview', locale)}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => insertAtCursor('\n## ')}
                title={t('editorToolHeading', locale)}
                aria-label={t('editorToolHeading', locale)}
                className="h-7 px-2 text-xs text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('editorToolHeading', locale)}</span>
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n- ')}
                title={t('editorToolBullet', locale)}
                aria-label={t('editorToolBullet', locale)}
                className="h-7 px-2 text-xs text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('editorToolBullet', locale)}</span>
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n1. ')}
                title={t('editorToolNumbered', locale)}
                aria-label={t('editorToolNumbered', locale)}
                className="h-7 px-2 text-xs text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('editorToolNumbered', locale)}</span>
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor('\n```\n\n```\n', 5)}
                title={t('editorToolCode', locale)}
                aria-label={t('editorToolCode', locale)}
                className="h-7 px-2 text-xs text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('editorToolCode', locale)}</span>
              </button>
              <button
                type="button"
                onClick={handleInsertTemplate}
                className="h-7 px-2.5 ml-1 text-xs font-medium text-[#E08E26] bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('editorToolTemplate', locale)}</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMono((prev) => !prev)}
                title={t('editorToolMono', locale)}
                aria-label={t('editorToolMono', locale)}
                aria-pressed={mono}
                className={`h-7 px-2 text-xs rounded-[2px] border inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  mono
                    ? 'bg-[#24282E] border-[#E08E26] text-[#E08E26]'
                    : 'bg-transparent border-transparent text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#282D34]'
                }`}
              >
                <Type className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-mono">Aa</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                disabled={!content.trim() && !title.trim()}
                className="h-7 px-2.5 text-xs text-[#9AA3AE] hover:text-[#ECEFF4] disabled:opacity-40 hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3DA86D]" aria-hidden="true" />
                    <span className="text-[#3DA86D]">{t('editorToolCopied', locale)}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('editorToolCopy', locale)}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Full-Height Textarea / Preview */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 lg:px-10 py-6 bg-[#181A1D]">
            {mode === 'write' ? (
              <textarea
                ref={textareaRef}
                id="prompt-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                maxLength={LIMITS.CONTENT_MAX}
                placeholder={t('fieldContentPlaceholder', locale)}
                aria-label={t('fieldContent', locale)}
                className={`w-full h-full min-h-[360px] max-w-4xl bg-transparent text-[#ECEFF4] placeholder-[#525A66] leading-7 outline-none resize-none ${
                  mono ? 'font-mono text-[14px]' : 'font-sans text-[15px] lg:text-[16px]'
                }`}
              />
            ) : (
              <PromptPreview content={content} locale={locale} />
            )}
          </div>
        </section>

        {/* Right Parameters Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 border-t lg:border-t-0 lg:border-l border-[#343942] bg-[#1E2126] p-5 lg:p-6 flex flex-col gap-6 lg:overflow-y-auto">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#9AA3AE]">
              {t('editorSectionSettings', locale)}
            </h3>

            {/* Category 2x3 Button Grid */}
            <div>
              <div className="text-xs font-semibold text-[#D8DEE9] mb-2">
                {t('fieldCategory', locale)}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      aria-pressed={active}
                      className={`h-9 px-3 text-xs font-medium rounded-[2px] border text-left transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#E08E26] border-[#E08E26] text-[#181A1D] font-semibold'
                          : 'bg-[#24282E] border-[#343942] text-[#D8DEE9] hover:border-[#E08E26]'
                      }`}
                    >
                      {t(getCategoryKey(cat), locale)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Priority 3-way Segmented Control */}
            <div>
              <div className="text-xs font-semibold text-[#D8DEE9] mb-2">
                {t('fieldPriority', locale)}
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#181A1D] border border-[#343942] rounded-[2px]">
                {PRIORITIES.map((prio) => {
                  const active = priority === prio;
                  const activeClass =
                    prio === 'urgent'
                      ? 'bg-[#D9534F] text-[#181A1D]'
                      : prio === 'normal'
                        ? 'bg-[#E08E26] text-[#181A1D]'
                        : 'bg-[#343942] text-[#ECEFF4]';
                  return (
                    <button
                      key={prio}
                      type="button"
                      onClick={() => setPriority(prio)}
                      aria-pressed={active}
                      className={`h-8 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                        active ? activeClass : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                      }`}
                    >
                      {t(getPriorityKey(prio), locale)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Length Meters */}
          <div className="pt-5 border-t border-[#343942] space-y-3">
            <h3 className="text-xs font-semibold text-[#9AA3AE]">
              {t('editorSectionCounters', locale)}
            </h3>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#D8DEE9]">{t('editorLimitTitle', locale)}</span>
                <span className="font-mono tabular-nums text-[#9AA3AE]">
                  {stats.titleLen}/{LIMITS.TITLE_MAX}
                </span>
              </div>
              <div className="h-1.5 bg-[#181A1D] rounded-[1px] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    titleRatio >= 100 ? 'bg-[#D9534F]' : 'bg-[#E08E26]'
                  }`}
                  style={{ width: `${titleRatio}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#D8DEE9]">{t('editorLimitContent', locale)}</span>
                <span className="font-mono tabular-nums text-[#9AA3AE]">
                  {stats.contentLen}/{LIMITS.CONTENT_MAX}
                </span>
              </div>
              <div className="h-1.5 bg-[#181A1D] rounded-[1px] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    contentRatio >= 100
                      ? 'bg-[#D9534F]'
                      : contentRatio >= 85
                        ? 'bg-[#E08E26]'
                        : 'bg-[#3DA86D]'
                  }`}
                  style={{ width: `${contentRatio}%` }}
                />
              </div>
            </div>
          </div>

          {/* Draft Autosave Info */}
          {!editingPrompt && hasDraft && (
            <div className="pt-5 border-t border-[#343942] flex items-center justify-between gap-2">
              <span className="text-xs text-[#3DA86D]">{t('editorDraftSaved', locale)}</span>
              <button
                type="button"
                onClick={handleClearDraft}
                className="text-xs font-medium text-[#9AA3AE] hover:text-[#E87A76] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{t('editorDraftClear', locale)}</span>
              </button>
            </div>
          )}

          {/* Keyboard Shortcuts */}
          <div className="pt-5 border-t border-[#343942] space-y-2.5 text-xs text-[#9AA3AE] mt-auto">
            <h3 className="font-semibold text-[#9AA3AE] mb-2">
              {t('editorShortcutsTitle', locale)}
            </h3>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorShortcutSave', locale)}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Ctrl+Enter
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorShortcutClose', locale)}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Esc
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorShortcutIndent', locale)}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Tab
              </kbd>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
