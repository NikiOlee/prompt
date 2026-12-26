import React from 'react';
import { Check } from 'lucide-react';
import { t } from '../i18n';
import type { Locale } from '../types';

interface PromptPreviewProps {
  content: string;
  locale: Locale;
  compact?: boolean;
  muted?: boolean;
}

const SAFE_URL_RE = /^(https?:\/\/|mailto:)/i;
const INLINE_TOKEN_RE =
  /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*\n]+\*|\[[^\]]+\]\([^)\s]+\))/g;

function renderInline(text: string, depth = 0): React.ReactNode[] {
  if (depth > 3) return [text];
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-[#1E2126] border border-[#343942] rounded-[2px] font-mono text-[0.88em] text-[#E08E26]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#ECEFF4]">
          {renderInline(part.slice(2, -2), depth + 1)}
        </strong>
      );
    }
    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={idx} className="line-through text-[#7D8794]">
          {renderInline(part.slice(2, -2), depth + 1)}
        </del>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {renderInline(part.slice(1, -1), depth + 1)}
        </em>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (SAFE_URL_RE.test(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#E08E26] underline decoration-[#E08E26]/60 hover:text-[#F09D34] hover:decoration-[#F09D34] break-all"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function PromptPreview({
  content,
  locale,
  compact = false,
  muted = false,
}: PromptPreviewProps) {
  const trimmed = content.trim();
  if (!trimmed) {
    return (
      <div className="text-sm text-[#7D8794] py-8">
        {t('editorPreviewEmpty', locale)}
      </div>
    );
  }

  const textTone = muted ? 'text-[#7D8794]' : 'text-[#D8DEE9]';
  const bodySize = compact ? 'text-sm leading-relaxed' : 'text-[15px] leading-7';

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let listItems: { text: string; checked?: boolean }[] = [];
  let listType: 'ul' | 'ol' | 'check' | null = null;
  let quoteLines: string[] = [];

  const flushList = (keyBase: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ul') {
      blocks.push(
        <ul key={`ul-${keyBase}`} className={`list-disc pl-6 space-y-1 ${bodySize} ${textTone}`}>
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item.text)}</li>
          ))}
        </ul>,
      );
    } else if (listType === 'ol') {
      blocks.push(
        <ol key={`ol-${keyBase}`} className={`list-decimal pl-6 space-y-1 ${bodySize} ${textTone}`}>
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item.text)}</li>
          ))}
        </ol>,
      );
    } else {
      blocks.push(
        <ul key={`chk-${keyBase}`} className={`space-y-1.5 ${bodySize} ${textTone}`}>
          {listItems.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className={`mt-1 w-4 h-4 shrink-0 rounded-[2px] border flex items-center justify-center ${
                  item.checked
                    ? 'bg-[#3DA86D] border-[#3DA86D] text-[#181A1D]'
                    : 'bg-[#181A1D] border-[#525A66]'
                }`}
              >
                {item.checked && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span className={item.checked ? 'line-through text-[#7D8794]' : undefined}>
                {renderInline(item.text)}
              </span>
            </li>
          ))}
        </ul>,
      );
    }
    listItems = [];
    listType = null;
  };

  const flushQuote = (keyBase: number) => {
    if (quoteLines.length === 0) return;
    blocks.push(
      <blockquote
        key={`q-${keyBase}`}
        className={`px-3.5 py-2 bg-[#1E2126] border border-[#343942] rounded-[2px] text-[#9AA3AE] ${bodySize} italic space-y-1`}
      >
        {quoteLines.map((ql, i) => (
          <p key={i}>{renderInline(ql)}</p>
        ))}
      </blockquote>,
    );
    quoteLines = [];
  };

  lines.forEach((rawLine, idx) => {
    if (rawLine.trimStart().startsWith('```')) {
      flushList(idx);
      flushQuote(idx);
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="p-3.5 bg-[#1E2126] border border-[#343942] rounded-[2px] font-mono text-[13px] text-[#ECEFF4] overflow-x-auto leading-relaxed"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>,
        );
        inCode = false;
        codeLines = [];
      }
      return;
    }

    if (inCode) {
      codeLines.push(rawLine);
      return;
    }

    if (/^>\s?/.test(rawLine.trimStart())) {
      flushList(idx);
      quoteLines.push(rawLine.trimStart().replace(/^>\s?/, ''));
      return;
    } else {
      flushQuote(idx);
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(rawLine.trim())) {
      flushList(idx);
      blocks.push(<hr key={`hr-${idx}`} className="border-t border-[#343942] my-3" />);
      return;
    }

    if (/^###\s+/.test(rawLine)) {
      flushList(idx);
      blocks.push(
        <h4
          key={`h3-${idx}`}
          className={`font-semibold tracking-wide text-[#ECEFF4] ${
            compact ? 'text-sm pt-1' : 'text-base pt-2'
          }`}
        >
          {renderInline(rawLine.replace(/^###\s+/, ''))}
        </h4>,
      );
      return;
    }

    if (/^##\s+/.test(rawLine)) {
      flushList(idx);
      blocks.push(
        <h3
          key={`h2-${idx}`}
          className={`font-display font-bold tracking-wide text-[#ECEFF4] border-b border-[#343942] ${
            compact ? 'text-lg pt-1 pb-0.5' : 'text-2xl pt-2 pb-1'
          }`}
        >
          {renderInline(rawLine.replace(/^##\s+/, ''))}
        </h3>,
      );
      return;
    }

    if (/^#\s+/.test(rawLine)) {
      flushList(idx);
      blocks.push(
        <h2
          key={`h1-${idx}`}
          className={`font-display font-bold tracking-wide text-[#ECEFF4] ${
            compact ? 'text-xl pt-1' : 'text-3xl pt-2'
          }`}
        >
          {renderInline(rawLine.replace(/^#\s+/, ''))}
        </h2>,
      );
      return;
    }

    const checkMatch = rawLine.trimStart().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
    if (checkMatch) {
      if (listType !== 'check') {
        flushList(idx);
        listType = 'check';
      }
      listItems.push({
        checked: checkMatch[1].toLowerCase() === 'x',
        text: checkMatch[2],
      });
      return;
    }

    if (/^[-*]\s+/.test(rawLine.trimStart())) {
      if (listType !== 'ul') {
        flushList(idx);
        listType = 'ul';
      }
      listItems.push({ text: rawLine.trimStart().replace(/^[-*]\s+/, '') });
      return;
    }

    if (/^\d+\.\s+/.test(rawLine.trimStart())) {
      if (listType !== 'ol') {
        flushList(idx);
        listType = 'ol';
      }
      listItems.push({ text: rawLine.trimStart().replace(/^\d+\.\s+/, '') });
      return;
    }

    flushList(idx);

    if (rawLine.trim() === '') {
      if (!compact) {
        blocks.push(<div key={`sp-${idx}`} className="h-2" />);
      }
    } else {
      blocks.push(
        <p key={`p-${idx}`} className={`${bodySize} ${textTone} whitespace-pre-wrap break-words`}>
          {renderInline(rawLine)}
        </p>,
      );
    }
  });

  flushList(lines.length);
  flushQuote(lines.length);
  if (inCode && codeLines.length > 0) {
    blocks.push(
      <pre
        key="code-tail"
        className="p-3.5 bg-[#1E2126] border border-[#343942] rounded-[2px] font-mono text-[13px] text-[#ECEFF4] overflow-x-auto leading-relaxed"
      >
        <code>{codeLines.join('\n')}</code>
      </pre>,
    );
  }

  return (
    <div className={compact ? 'space-y-1.5 max-w-3xl' : 'space-y-2.5 max-w-4xl'}>
      {blocks}
    </div>
  );
}
