import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingPrompt) {
      setTitle(editingPrompt.title);
      setContent(editingPrompt.content);
      setCategory(editingPrompt.category);
      setPriority(editingPrompt.priority);
    } else {
      setTitle('');
      setContent('');
      setCategory('gameplay');
      setPriority('normal');
    }
    setError(null);
  }, [isOpen, editingPrompt]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (cleanTitle.length < LIMITS.TITLE_MIN || cleanTitle.length > LIMITS.TITLE_MAX) {
      setError(t('validationTitle', locale));
      return;
    }
    if (cleanContent.length < LIMITS.CONTENT_MIN || cleanContent.length > LIMITS.CONTENT_MAX) {
      setError(t('validationContent', locale));
      return;
    }
    setError(null);
    await onSave({
      title: cleanTitle,
      content: cleanContent,
      category,
      priority,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-modal-title"
    >
      <div className="w-full max-w-xl bg-[#24282E] border border-[#343942] rounded-[4px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#343942] flex items-center justify-between gap-4 bg-[#1E2126]">
          <h2
            id="prompt-modal-title"
            className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4]"
          >
            {editingPrompt ? t('formEditTitle', locale) : t('formCreateTitle', locale)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('actionCancel', locale)}
            className="w-8 h-8 flex items-center justify-center text-[#9AA3AE] hover:text-[#ECEFF4] hover:bg-[#2C3138] rounded-[2px] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="prompt-title" className="text-xs font-semibold text-[#D8DEE9]">
                {t('fieldTitle', locale)}
              </label>
              <span className="text-xs font-mono tabular-nums text-[#7D8794]">
                {title.trim().length}/{LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              id="prompt-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={LIMITS.TITLE_MAX}
              placeholder={t('fieldTitlePlaceholder', locale)}
              autoFocus
              className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#6B7480] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prompt-category" className="block text-xs font-semibold text-[#D8DEE9] mb-1.5">
                {t('fieldCategory', locale)}
              </label>
              <select
                id="prompt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PromptCategory)}
                className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] outline-none cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(getCategoryKey(cat), locale)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prompt-priority" className="block text-xs font-semibold text-[#D8DEE9] mb-1.5">
                {t('fieldPriority', locale)}
              </label>
              <select
                id="prompt-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PromptPriority)}
                className="w-full h-10 px-3 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] outline-none cursor-pointer"
              >
                {PRIORITIES.map((prio) => (
                  <option key={prio} value={prio}>
                    {t(getPriorityKey(prio), locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="prompt-content" className="text-xs font-semibold text-[#D8DEE9]">
                {t('fieldContent', locale)}
              </label>
              <span className="text-xs font-mono tabular-nums text-[#7D8794]">
                {content.trim().length}/{LIMITS.CONTENT_MAX}
              </span>
            </div>
            <textarea
              id="prompt-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={LIMITS.CONTENT_MAX}
              placeholder={t('fieldContentPlaceholder', locale)}
              className="w-full px-3 py-2.5 bg-[#181A1D] border border-[#343942] focus:border-[#E08E26] rounded-[2px] text-sm text-[#ECEFF4] placeholder-[#6B7480] leading-relaxed outline-none resize-y"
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

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#343942]">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-9 px-4 bg-[#181A1D] border border-[#343942] hover:border-[#525A66] text-[#D8DEE9] text-sm font-medium rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('actionCancel', locale)}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-9 px-5 bg-[#E08E26] hover:bg-[#F09D34] active:bg-[#C97C1B] disabled:opacity-50 disabled:cursor-not-allowed text-[#181A1D] text-sm font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
            >
              {editingPrompt ? t('actionSave', locale) : t('actionSubmit', locale)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
