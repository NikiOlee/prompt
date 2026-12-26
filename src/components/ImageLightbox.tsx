import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { t } from '../i18n';
import type { Locale } from '../types';
import { downloadDataUrl, formatBytes } from '../utils';

export interface LightboxImageItem {
  id: string;
  name: string;
  width: number;
  height: number;
  sizeBytes: number;
  dataUrl: string;
}

interface ImageLightboxProps {
  locale: Locale;
  items: LightboxImageItem[];
  index: number;
  onIndexChange: (nextIndex: number) => void;
  onClose: () => void;
}

export function ImageLightbox({
  locale,
  items,
  index,
  onIndexChange,
  onClose,
}: ImageLightboxProps) {
  const current = items[index];
  const hasMultiple = items.length > 1;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (hasMultiple && e.key === 'ArrowLeft') {
        e.preventDefault();
        onIndexChange((index - 1 + items.length) % items.length);
      } else if (hasMultiple && e.key === 'ArrowRight') {
        e.preventDefault();
        onIndexChange((index + 1) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [index, items.length, hasMultiple, onIndexChange, onClose]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/92 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={current.name}
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="h-14 shrink-0 px-4 lg:px-6 bg-[#181A1D]/95 border-b border-[#343942] flex items-center justify-between gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex items-center gap-3">
          <span className="text-sm font-medium text-[#ECEFF4] truncate">
            {current.name}
          </span>
          <span className="hidden sm:inline font-mono tabular-nums text-xs text-[#9AA3AE] whitespace-nowrap">
            {current.width}×{current.height} · {formatBytes(current.sizeBytes)}
          </span>
          {hasMultiple && (
            <span className="font-mono tabular-nums text-xs text-[#E08E26] whitespace-nowrap">
              {index + 1}/{items.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadDataUrl(current.dataUrl, current.name)}
            className="h-8 px-3 bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] text-[#ECEFF4] text-xs font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('attachDownload', locale)}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('attachCloseViewer', locale)}
            title={t('attachCloseViewer', locale)}
            className="h-8 w-8 bg-[#24282E] border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] text-[#ECEFF4] rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-4 lg:p-8 select-none">
        {hasMultiple && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onIndexChange((index - 1 + items.length) % items.length);
            }}
            aria-label="Previous image"
            className="absolute left-3 lg:left-6 top-1/2 -translate-y-1/2 h-10 w-10 bg-[#181A1D]/90 border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] text-[#ECEFF4] rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer z-10"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        )}

        <img
          src={current.dataUrl}
          alt={current.name}
          onClick={(e) => e.stopPropagation()}
          className="max-w-full max-h-full object-contain border border-[#343942] rounded-[2px] bg-[#181A1D]"
        />

        {hasMultiple && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onIndexChange((index + 1) % items.length);
            }}
            aria-label="Next image"
            className="absolute right-3 lg:right-6 top-1/2 -translate-y-1/2 h-10 w-10 bg-[#181A1D]/90 border border-[#343942] hover:border-[#E08E26] hover:text-[#E08E26] text-[#ECEFF4] rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer z-10"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
