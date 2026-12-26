import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowLeft,
  Bold,
  Bookmark,
  Check,
  Code,
  Columns2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  Minus,
  PencilLine,
  Quote,
  RotateCcw,
  Send,
  Strikethrough,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { t } from '../i18n';
import {
  CATEGORIES,
  LIMITS,
  PRIORITIES,
  type EditorAttachment,
  type Locale,
  type PromptCategory,
  type PromptPriority,
  type PromptTask,
} from '../types';
import {
  compressImageFile,
  downloadMarkdownFile,
  formatBytes,
  getCategoryKey,
  getPriorityKey,
  ImageCompressError,
} from '../utils';
import { ImageLightbox } from './ImageLightbox';
import { PromptPreview } from './PromptPreview';

const DRAFT_STORAGE_KEY = 'ironsky_prompt_draft';

type EditorMode = 'write' | 'split' | 'preview';

interface DraftData {
  title: string;
  content: string;
  category: PromptCategory;
  priority: PromptPriority;
}

interface PromptFormModalProps {
  locale: Locale;
  isOpen: boolean;
  currentUid: string;
  editingPrompt: PromptTask | null;
  initialAttachments: EditorAttachment[];
  attachmentsLoading: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    content: string;
    category: PromptCategory;
    priority: PromptPriority;
    status: 'draft' | 'pending';
    attachments: EditorAttachment[];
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
  currentUid,
  editingPrompt,
  initialAttachments,
  attachmentsLoading,
  busy,
  onClose,
  onSave,
}: PromptFormModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PromptCategory>('gameplay');
  const [priority, setPriority] = useState<PromptPriority>('normal');
  const [mode, setMode] = useState<EditorMode>('split');
  const [mono, setMono] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<EditorAttachment[]>([]);
  const [processingImages, setProcessingImages] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const hydratedPromptIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      hydratedPromptIdRef.current = null;
      return;
    }
    setMode(window.innerWidth >= 1024 ? 'split' : 'write');
    setError(null);
    setNotice(null);
    setIsDragging(false);
    setCopied(false);
    setLightboxIndex(null);
    setProcessingImages(false);

    if (editingPrompt) {
      setTitle(editingPrompt.title);
      setContent(editingPrompt.content);
      setCategory(editingPrompt.category);
      setPriority(editingPrompt.priority);
      setHasDraft(false);
      setAttachments(initialAttachments);
      hydratedPromptIdRef.current = attachmentsLoading ? null : editingPrompt.id;
    } else {
      setAttachments([]);
      hydratedPromptIdRef.current = null;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingPrompt]);

  useEffect(() => {
    if (!isOpen || !editingPrompt || attachmentsLoading) return;
    if (hydratedPromptIdRef.current === editingPrompt.id) return;
    hydratedPromptIdRef.current = editingPrompt.id;
    setAttachments(initialAttachments);
  }, [isOpen, editingPrompt, attachmentsLoading, initialAttachments]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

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

  const submitForm = useCallback(
    async (targetStatus: 'draft' | 'pending' = 'pending') => {
      if (attachmentsLoading || processingImages) return;
      const cleanTitle = title.trim();
      const cleanContent = content.trim();
      if (targetStatus === 'draft') {
        if (cleanTitle.length < LIMITS.TITLE_DRAFT_MIN || cleanTitle.length > LIMITS.TITLE_MAX) {
          setError(t('validationDraftTitle', locale));
          titleInputRef.current?.focus();
          return;
        }
        if (cleanContent.length > LIMITS.CONTENT_MAX) {
          setError(t('validationContent', locale));
          return;
        }
      } else {
        if (cleanTitle.length < LIMITS.TITLE_MIN || cleanTitle.length > LIMITS.TITLE_MAX) {
          setError(t('validationTitle', locale));
          titleInputRef.current?.focus();
          return;
        }
        if (cleanContent.length < LIMITS.CONTENT_MIN || cleanContent.length > LIMITS.CONTENT_MAX) {
          setError(t('validationContent', locale));
          if (mode === 'preview') setMode('write');
          textareaRef.current?.focus();
          return;
        }
      }
      setError(null);
      await onSave({
        title: cleanTitle,
        content: cleanContent,
        category,
        priority,
        status: targetStatus,
        attachments,
      });
      if (!editingPrompt) {
        clearDraftStorage();
        setHasDraft(false);
      }
    },
    [
      title,
      content,
      category,
      priority,
      locale,
      onSave,
      editingPrompt,
      mode,
      attachments,
      attachmentsLoading,
      processingImages,
    ],
  );

  const wrapSelection = useCallback(
    (prefix: string, suffix: string, placeholder: string) => {
      if (mode === 'preview') setMode('write');
      const el = textareaRef.current;
      if (!el) {
        setContent((prev) => `${prev}${prefix}${placeholder}${suffix}`.slice(0, LIMITS.CONTENT_MAX));
        return;
      }
      const start = el.selectionStart ?? content.length;
      const end = el.selectionEnd ?? content.length;
      const selected = content.slice(start, end) || placeholder;
      const before = content.slice(0, start);
      const after = content.slice(end);
      const inserted = `${prefix}${selected}${suffix}`;
      const next = (before + inserted + after).slice(0, LIMITS.CONTENT_MAX);
      setContent(next);
      window.requestAnimationFrame(() => {
        el.focus();
        const selStart = Math.min(start + prefix.length, next.length);
        const selEnd = Math.min(selStart + selected.length, next.length);
        el.setSelectionRange(selStart, selEnd);
      });
    },
    [content, mode],
  );

  const insertBlockPrefix = useCallback(
    (prefix: string) => {
      if (mode === 'preview') setMode('write');
      const el = textareaRef.current;
      if (!el) {
        const sep = content && !content.endsWith('\n') ? '\n' : '';
        setContent((content + sep + prefix).slice(0, LIMITS.CONTENT_MAX));
        return;
      }
      const start = el.selectionStart ?? content.length;
      const end = el.selectionEnd ?? content.length;
      const before = content.slice(0, start);
      const after = content.slice(end);
      const selected = content.slice(start, end);
      const needsNewline = before.length > 0 && !before.endsWith('\n');
      const lead = needsNewline ? '\n' : '';
      const inserted = selected
        ? lead +
          selected
            .split('\n')
            .map((line) => `${prefix}${line}`)
            .join('\n')
        : `${lead}${prefix}`;
      const next = (before + inserted + after).slice(0, LIMITS.CONTENT_MAX);
      setContent(next);
      window.requestAnimationFrame(() => {
        el.focus();
        const pos = Math.min(start + inserted.length, next.length);
        el.setSelectionRange(pos, pos);
      });
    },
    [content, mode],
  );

  const insertRaw = useCallback(
    (snippet: string, cursorBackOffset = 0) => {
      if (mode === 'preview') setMode('write');
      const el = textareaRef.current;
      if (!el) {
        setContent((prev) => (prev + snippet).slice(0, LIMITS.CONTENT_MAX));
        return;
      }
      const start = el.selectionStart ?? content.length;
      const end = el.selectionEnd ?? content.length;
      const before = content.slice(0, start);
      const after = content.slice(end);
      const needsNewline = before.length > 0 && !before.endsWith('\n') && snippet.startsWith('\n');
      const finalSnippet = needsNewline ? snippet : snippet.replace(/^\n/, '');
      const next = (before + finalSnippet + after).slice(0, LIMITS.CONTENT_MAX);
      setContent(next);
      window.requestAnimationFrame(() => {
        el.focus();
        const pos = Math.max(0, Math.min(start + finalSnippet.length - cursorBackOffset, next.length));
        el.setSelectionRange(pos, pos);
      });
    },
    [content, mode],
  );

  const insertLink = useCallback(() => {
    const label = t('editorPlaceholderLink', locale);
    wrapSelection('[', '](https://)', label);
  }, [locale, wrapSelection]);

  // Global hotkeys
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (lightboxIndex !== null) return;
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
  }, [isOpen, busy, onClose, submitForm, lightboxIndex]);

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      insertRaw('  ');
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 'b') {
        e.preventDefault();
        wrapSelection('**', '**', t('editorPlaceholderBold', locale));
      } else if (k === 'i') {
        e.preventDefault();
        wrapSelection('*', '*', t('editorPlaceholderItalic', locale));
      } else if (k === 'e') {
        e.preventDefault();
        wrapSelection('`', '`', t('editorPlaceholderCode', locale));
      } else if (k === 'k') {
        e.preventDefault();
        insertLink();
      }
    }
  };

  const stats = useMemo(() => {
    const trimmedContent = content.trim();
    const words = trimmedContent ? trimmedContent.split(/\s+/).length : 0;
    return {
      titleLen: title.trim().length,
      contentLen: trimmedContent.length,
      words,
    };
  }, [title, content]);

  const handleInsertTemplate = () => {
    const template = t('editorTemplateText', locale);
    if (!title.trim()) {
      setTitle(t('editorTemplateDefaultTitle', locale));
    }
    if (mode === 'preview') setMode('write');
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

  const addImageFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const available = LIMITS.MAX_ATTACHMENTS - attachments.length;
      if (available <= 0) {
        setError(t('attachLimitReached', locale));
        return;
      }

      const toProcess = files.slice(0, available);
      const hitLimit = files.length > available;
      setProcessingImages(true);
      setError(null);

      const added: EditorAttachment[] = [];
      let lastError: string | null = null;

      for (const file of toProcess) {
        try {
          const result = await compressImageFile(file);
          added.push({
            id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: result.name,
            mimeType: result.mimeType,
            width: result.width,
            height: result.height,
            sizeBytes: result.sizeBytes,
            dataUrl: result.dataUrl,
          });
        } catch (err) {
          if (err instanceof ImageCompressError) {
            if (err.code === 'too_large') lastError = t('attachTooLarge', locale);
            else if (err.code === 'invalid_type') lastError = t('attachInvalidType', locale);
            else lastError = t('attachFailed', locale);
          } else {
            lastError = t('attachFailed', locale);
          }
        }
      }

      if (added.length > 0) {
        setAttachments((prev) => [...prev, ...added].slice(0, LIMITS.MAX_ATTACHMENTS));
      }
      if (lastError) {
        setError(lastError);
      } else if (hitLimit) {
        setError(t('attachLimitReached', locale));
      }
      setProcessingImages(false);
    },
    [attachments.length, locale],
  );

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
    setLightboxIndex(null);
  };

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLDivElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const ext = item.type.split('/')[1] || 'png';
            const named =
              file.name && file.name !== 'image.png'
                ? file
                : new File([file], `screenshot-${Date.now()}.${ext}`, { type: file.type });
            imageFiles.push(named);
          }
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        void addImageFiles(imageFiles);
      }
    },
    [addImageFiles],
  );

  const loadTextFile = useCallback(
    async (file: File) => {
      try {
        const lower = file.name.toLowerCase();
        const isBinaryExt = /\.(png|jpe?g|gif|webp|bmp|pdf|zip|rar|7z|mp3|wav|mp4|exe|bin|woff2?)$/.test(
          lower,
        );
        if (isBinaryExt) {
          setError(t('editorFileError', locale));
          return;
        }
        const rawText = await file.text();
        if (rawText.includes('\u0000')) {
          setError(t('editorFileError', locale));
          return;
        }
        const isCodeExt = /\.(ts|tsx|js|jsx|mjs|cjs|css|html|json|yml|yaml|sql|py|sh|xml)$/.test(
          lower,
        );
        const langTag = isCodeExt ? lower.split('.').pop() || '' : '';
        const formatted = isCodeExt
          ? `### ${file.name}\n\`\`\`${langTag}\n${rawText.trimEnd()}\n\`\`\`\n`
          : rawText;

        const baseName = file.name.replace(/\.[^.]+$/, '').slice(0, LIMITS.TITLE_MAX);
        if (!title.trim() && baseName) {
          setTitle(baseName);
        }

        const nextRaw = content.trim()
          ? `${content.trimEnd()}\n\n${formatted}`
          : formatted;
        const truncated = nextRaw.length > LIMITS.CONTENT_MAX;
        setContent(nextRaw.slice(0, LIMITS.CONTENT_MAX));
        setError(null);
        setNotice(
          truncated
            ? `${file.name}: ${t('editorFileTruncated', locale)}`
            : `${file.name}: ${t('editorFileLoaded', locale)}`,
        );
        window.setTimeout(() => setNotice(null), 3500);
        if (mode === 'preview') setMode('split');
      } catch {
        setError(t('editorFileError', locale));
      }
    },
    [content, title, locale, mode],
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitForm(editingPrompt?.status === 'draft' ? 'pending' : 'pending');
  };

  if (!isOpen) return null;

  const isEditingClosed =
    editingPrompt?.status === 'done' || editingPrompt?.status === 'rejected';
  const canSaveAsDraft =
    !isEditingClosed && (!editingPrompt || editingPrompt.authorId === currentUid);
  const contentRatio = Math.min(100, Math.round((stats.contentLen / LIMITS.CONTENT_MAX) * 100));
  const titleRatio = Math.min(100, Math.round((stats.titleLen / LIMITS.TITLE_MAX) * 100));
  const showWrite = mode === 'write' || mode === 'split';
  const showPreview = mode === 'preview' || mode === 'split';

  const toolBtnClass =
    'h-7 w-7 text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#282D34] rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0';

  const isLockedBusy = busy || attachmentsLoading || processingImages;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181A1D] text-[#ECEFF4] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-header-title"
      onPaste={handlePaste}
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

          {canSaveAsDraft && (
            <button
              type="button"
              onClick={() => void submitForm('draft')}
              disabled={isLockedBusy}
              className="h-9 px-3 bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] disabled:opacity-50 text-[#ECEFF4] text-xs font-semibold rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('editorSaveDraft', locale)}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void submitForm('pending')}
            disabled={isLockedBusy}
            className="h-9 px-4 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-50 disabled:cursor-not-allowed text-[#181A1D] text-sm font-semibold rounded-[2px] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {editingPrompt?.status === 'draft'
                ? t('editorPublishDraft', locale)
                : editingPrompt
                  ? t('actionSave', locale)
                  : t('actionSubmit', locale)}
            </span>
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
        <section className="lg:col-span-9 xl:col-span-9 flex flex-col min-h-[65vh] lg:min-h-0 lg:overflow-hidden">
          {/* Title Input */}
          <div className="px-5 lg:px-8 pt-5 pb-3.5 border-b border-[#343942] bg-[#181A1D]">
            <input
              ref={titleInputRef}
              id="prompt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={LIMITS.TITLE_MAX}
              placeholder={t('fieldTitlePlaceholder', locale)}
              aria-label={t('fieldTitle', locale)}
              className="w-full bg-transparent font-display text-3xl lg:text-[34px] font-bold tracking-wide text-[#ECEFF4] placeholder-[#525A66] outline-none"
            />
            {error && (
              <div
                role="alert"
                className="mt-2.5 px-3 py-2 bg-[#D9534F]/12 border border-[#D9534F]/50 rounded-[2px] text-xs text-[#F2B5B3]"
              >
                {error}
              </div>
            )}
            {notice && (
              <div
                role="status"
                className="mt-2.5 px-3 py-2 bg-[#3DA86D]/12 border border-[#3DA86D]/50 rounded-[2px] text-xs text-[#A8DFBF]"
              >
                {notice}
              </div>
            )}
          </div>

          {/* Markdown Formatting Toolbar */}
          <div className="px-4 lg:px-8 py-2 border-b border-[#343942] bg-[#1E2126] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-0.5">
              {/* View Mode Toggle: Write | Split | Preview */}
              <div
                className="inline-flex items-center p-0.5 bg-[#181A1D] border border-[#343942] rounded-[2px] mr-2"
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'write'}
                  onClick={() => setMode('write')}
                  className={`h-6 px-2 text-xs font-semibold rounded-[2px] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'write'
                      ? 'bg-[#E08E26] text-[#181A1D]'
                      : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                  }`}
                >
                  <PencilLine className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('editorModeWrite', locale)}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'split'}
                  onClick={() => setMode('split')}
                  className={`hidden md:inline-flex h-6 px-2 text-xs font-semibold rounded-[2px] items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'split'
                      ? 'bg-[#E08E26] text-[#181A1D]'
                      : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('editorModeSplit', locale)}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'preview'}
                  onClick={() => setMode('preview')}
                  className={`h-6 px-2 text-xs font-semibold rounded-[2px] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'preview'
                      ? 'bg-[#E08E26] text-[#181A1D]'
                      : 'text-[#9AA3AE] hover:text-[#ECEFF4]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('editorModePreview', locale)}</span>
                </button>
              </div>

              {/* Group 1: Text style */}
              <button
                type="button"
                onClick={() => wrapSelection('**', '**', t('editorPlaceholderBold', locale))}
                title={t('editorToolBold', locale)}
                aria-label={t('editorToolBold', locale)}
                className={toolBtnClass}
              >
                <Bold className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('*', '*', t('editorPlaceholderItalic', locale))}
                title={t('editorToolItalic', locale)}
                aria-label={t('editorToolItalic', locale)}
                className={toolBtnClass}
              >
                <Italic className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('~~', '~~', t('editorPlaceholderStrike', locale))}
                title={t('editorToolStrike', locale)}
                aria-label={t('editorToolStrike', locale)}
                className={toolBtnClass}
              >
                <Strikethrough className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => wrapSelection('`', '`', t('editorPlaceholderCode', locale))}
                title={t('editorToolInlineCode', locale)}
                aria-label={t('editorToolInlineCode', locale)}
                className={toolBtnClass}
              >
                <Code className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={insertLink}
                title={t('editorToolLink', locale)}
                aria-label={t('editorToolLink', locale)}
                className={toolBtnClass}
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <span className="w-px h-4 bg-[#343942] mx-1.5" aria-hidden="true" />

              {/* Group 2: Headings & quote */}
              <button
                type="button"
                onClick={() => insertBlockPrefix('## ')}
                title={t('editorToolHeading', locale)}
                aria-label={t('editorToolHeading', locale)}
                className={toolBtnClass}
              >
                <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertBlockPrefix('### ')}
                title={t('editorToolSubheading', locale)}
                aria-label={t('editorToolSubheading', locale)}
                className={toolBtnClass}
              >
                <Heading3 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertBlockPrefix('> ')}
                title={t('editorToolQuote', locale)}
                aria-label={t('editorToolQuote', locale)}
                className={toolBtnClass}
              >
                <Quote className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <span className="w-px h-4 bg-[#343942] mx-1.5" aria-hidden="true" />

              {/* Group 3: Lists & blocks */}
              <button
                type="button"
                onClick={() => insertBlockPrefix('- ')}
                title={t('editorToolBullet', locale)}
                aria-label={t('editorToolBullet', locale)}
                className={toolBtnClass}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertBlockPrefix('1. ')}
                title={t('editorToolNumbered', locale)}
                aria-label={t('editorToolNumbered', locale)}
                className={toolBtnClass}
              >
                <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertBlockPrefix('- [ ] ')}
                title={t('editorToolChecklist', locale)}
                aria-label={t('editorToolChecklist', locale)}
                className={toolBtnClass}
              >
                <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertRaw('\n```\n\n```\n', 5)}
                title={t('editorToolCode', locale)}
                aria-label={t('editorToolCode', locale)}
                className={toolBtnClass}
              >
                <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => insertRaw('\n---\n')}
                title={t('editorToolDivider', locale)}
                aria-label={t('editorToolDivider', locale)}
                className={toolBtnClass}
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleInsertTemplate}
                className="h-7 px-2.5 ml-1.5 text-xs font-medium text-[#E08E26] bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('editorToolTemplate', locale)}</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = '';
                  if (files.length > 0) void addImageFiles(files);
                }}
              />
              <button
                type="button"
                disabled={processingImages || attachments.length >= LIMITS.MAX_ATTACHMENTS}
                onClick={() => imageInputRef.current?.click()}
                title={t('attachAddImage', locale)}
                aria-label={t('attachAddImage', locale)}
                className="h-7 px-2 text-xs text-[#D8DEE9] hover:text-[#E08E26] disabled:opacity-40 hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {processingImages ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E08E26]" aria-hidden="true" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">{t('attachAddImage', locale)}</span>
                {attachments.length > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-[#E08E26]">
                    {attachments.length}/{LIMITS.MAX_ATTACHMENTS}
                  </span>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.txt,.json,.ts,.tsx,.js,.jsx,.css,.html,.yml,.yaml,.csv,.sql,.py,.sh,.xml,text/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void loadTextFile(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={t('editorUploadFile', locale)}
                aria-label={t('editorUploadFile', locale)}
                className="h-7 px-2 text-xs text-[#D8DEE9] hover:text-[#E08E26] hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('editorUploadFile', locale)}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadMarkdownFile(title, content)}
                disabled={!content.trim() && !title.trim()}
                title={t('editorDownloadFile', locale)}
                aria-label={t('editorDownloadFile', locale)}
                className="h-7 px-2 text-xs text-[#D8DEE9] hover:text-[#E08E26] disabled:opacity-40 hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">{t('editorDownloadFile', locale)}</span>
              </button>

              <span className="w-px h-4 bg-[#343942] mx-1" aria-hidden="true" />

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
                className="h-7 px-2 text-xs text-[#9AA3AE] hover:text-[#ECEFF4] disabled:opacity-40 hover:bg-[#282D34] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3DA86D]" aria-hidden="true" />
                    <span className="text-[#3DA86D]">{t('editorToolCopied', locale)}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">{t('editorToolCopy', locale)}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Editor / Split / Preview Area with Drag-and-Drop */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isDragging) setIsDragging(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsDragging(false);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const dropped = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
              if (dropped.length === 0) return;
              const imageFiles = dropped.filter(
                (f) =>
                  f.type.startsWith('image/') ||
                  /\.(png|jpe?g|webp|gif)$/i.test(f.name),
              );
              const otherFiles = dropped.filter((f) => !imageFiles.includes(f));
              if (imageFiles.length > 0) {
                void addImageFiles(imageFiles);
              }
              if (otherFiles[0]) {
                void loadTextFile(otherFiles[0]);
              }
            }}
            className={`relative flex-1 min-h-0 grid ${
              mode === 'split'
                ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#343942]'
                : 'grid-cols-1'
            } lg:overflow-hidden`}
          >
            {isDragging && (
              <div className="pointer-events-none absolute inset-0 z-20 bg-[#181A1D]/90 border-2 border-dashed border-[#E08E26] flex items-center justify-center p-6">
                <div className="text-sm font-semibold text-[#E08E26] text-center">
                  {t('attachDropHint', locale)}
                </div>
              </div>
            )}
            {showWrite && (
              <div className="min-h-[320px] lg:min-h-0 h-full overflow-y-auto px-5 lg:px-8 py-5 bg-[#181A1D]">
                <textarea
                  ref={textareaRef}
                  id="prompt-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  maxLength={LIMITS.CONTENT_MAX}
                  placeholder={t('fieldContentPlaceholder', locale)}
                  aria-label={t('fieldContent', locale)}
                  className={`w-full h-full min-h-[300px] bg-transparent text-[#ECEFF4] placeholder-[#525A66] leading-7 outline-none resize-none ${
                    mono ? 'font-mono text-[13.5px]' : 'font-sans text-[15px]'
                  }`}
                />
              </div>
            )}
            {showPreview && (
              <div className="min-h-[240px] lg:min-h-0 h-full overflow-y-auto px-5 lg:px-8 py-5 bg-[#1A1D21]">
                <PromptPreview content={content} locale={locale} />
              </div>
            )}
          </div>
        </section>

        {/* Right Parameters Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-3 border-t lg:border-t-0 lg:border-l border-[#343942] bg-[#1E2126] p-5 flex flex-col gap-6 lg:overflow-y-auto">
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#9AA3AE]">
              {t('editorSectionSettings', locale)}
            </h3>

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
                      className={`h-9 px-2.5 text-xs font-medium rounded-[2px] border text-left transition-colors cursor-pointer truncate ${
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

          {/* Attached Images Section */}
          <div className="pt-5 border-t border-[#343942] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#9AA3AE]">
                {t('attachSectionTitle', locale)}
              </h3>
              <span className="font-mono tabular-nums text-[11px] text-[#9AA3AE]">
                {attachments.length}/{LIMITS.MAX_ATTACHMENTS}
              </span>
            </div>

            <button
              type="button"
              disabled={processingImages || attachments.length >= LIMITS.MAX_ATTACHMENTS}
              onClick={() => imageInputRef.current?.click()}
              className="w-full h-9 px-3 bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] disabled:opacity-45 disabled:cursor-not-allowed text-[#ECEFF4] text-xs font-medium rounded-[2px] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {processingImages ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E08E26]" aria-hidden="true" />
                  <span>{t('attachProcessing', locale)}</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('attachAddImage', locale)}</span>
                </>
              )}
            </button>

            <p className="text-[11px] leading-relaxed text-[#7D8794]">
              {t('attachHint', locale)}
            </p>

            {attachmentsLoading && (
              <div className="flex items-center gap-2 text-xs text-[#9AA3AE] py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E08E26]" aria-hidden="true" />
                <span>{t('attachLoading', locale)}</span>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {attachments.map((img, idx) => (
                  <div
                    key={img.id}
                    className="group relative bg-[#181A1D] border border-[#343942] hover:border-[#E08E26] rounded-[2px] overflow-hidden transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="block w-full aspect-[4/3] overflow-hidden cursor-pointer bg-[#121417]"
                      title={img.name}
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(img.id)}
                      aria-label={t('attachRemove', locale)}
                      title={t('attachRemove', locale)}
                      className="absolute top-1 right-1 h-6 w-6 bg-[#181A1D]/90 border border-[#343942] hover:border-[#D9534F] hover:bg-[#D9534F] text-[#ECEFF4] hover:text-[#181A1D] rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <div className="px-1.5 py-1 border-t border-[#343942] flex items-center justify-between gap-1 text-[10px] text-[#9AA3AE]">
                      <span className="truncate">{img.name}</span>
                      <span className="font-mono tabular-nums shrink-0 text-[#7D8794]">
                        {formatBytes(img.sizeBytes)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Draft Info */}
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
          <div className="pt-5 border-t border-[#343942] space-y-2 text-xs text-[#9AA3AE] mt-auto">
            <h3 className="font-semibold text-[#9AA3AE] mb-2">
              {t('editorShortcutsTitle', locale)}
            </h3>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorToolBold', locale).replace(/\s*\(.+\)$/, '')}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Ctrl+B
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorToolItalic', locale).replace(/\s*\(.+\)$/, '')}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Ctrl+I
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorToolInlineCode', locale).replace(/\s*\(.+\)$/, '')}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Ctrl+E
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>{t('editorToolLink', locale).replace(/\s*\(.+\)$/, '')}</span>
              <kbd className="px-1.5 py-0.5 bg-[#24282E] border border-[#343942] rounded-[2px] font-mono text-[11px] text-[#ECEFF4]">
                Ctrl+K
              </kbd>
            </div>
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
          </div>
        </aside>
      </form>

      {lightboxIndex !== null && (
        <ImageLightbox
          locale={locale}
          items={attachments}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}
