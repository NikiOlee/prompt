import React from 'react';
import { t } from '../i18n';
import type { Locale } from '../types';

interface PromptPreviewProps {
  content: string;
  locale: Locale;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-[#1E2126] border border-[#343942] rounded-[2px] font-mono text-[13px] text-[#E08E26]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#ECEFF4]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function PromptPreview({ content, locale }: PromptPreviewProps) {
  const trimmed = content.trim();
  if (!trimmed) {
    return (
      <div className="text-sm text-[#7D8794] py-8">
        {t('editorPreviewEmpty', locale)}
      </div>
    );
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (keyBase: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ul') {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="list-disc pl-6 space-y-1.5 text-[15px] text-[#D8DEE9] leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
    } else {
      blocks.push(
        <ol key={`ol-${keyBase}`} className="list-decimal pl-6 space-y-1.5 text-[15px] text-[#D8DEE9] leading-relaxed">
          {listItems.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine;
    if (line.trimStart().startsWith('```')) {
      flushList(idx);
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="p-4 bg-[#1E2126] border border-[#343942] rounded-[2px] font-mono text-[13px] text-[#ECEFF4] overflow-x-auto leading-relaxed"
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
      codeLines.push(line);
      return;
    }

    if (/^##\s+/.test(line)) {
      flushList(idx);
      blocks.push(
        <h3
          key={`h2-${idx}`}
          className="font-display text-2xl font-bold tracking-wide text-[#ECEFF4] pt-2 pb-1 border-b border-[#343942]"
        >
          {renderInline(line.replace(/^##\s+/, ''))}
        </h3>,
      );
      return;
    }

    if (/^#\s+/.test(line)) {
      flushList(idx);
      blocks.push(
        <h2
          key={`h1-${idx}`}
          className="font-display text-3xl font-bold tracking-wide text-[#ECEFF4] pt-2"
        >
          {renderInline(line.replace(/^#\s+/, ''))}
        </h2>,
      );
      return;
    }

    if (/^[-*]\s+/.test(line.trimStart())) {
      if (listType !== 'ul') {
        flushList(idx);
        listType = 'ul';
      }
      listItems.push(line.trimStart().replace(/^[-*]\s+/, ''));
      return;
    }

    if (/^\d+\.\s+/.test(line.trimStart())) {
      if (listType !== 'ol') {
        flushList(idx);
        listType = 'ol';
      }
      listItems.push(line.trimStart().replace(/^\d+\.\s+/, ''));
      return;
    }

    flushList(idx);

    if (line.trim() === '') {
      blocks.push(<div key={`sp-${idx}`} className="h-2" />);
    } else {
      blocks.push(
        <p key={`p-${idx}`} className="text-[15px] text-[#D8DEE9] leading-7 whitespace-pre-wrap break-words">
          {renderInline(line)}
        </p>,
      );
    }
  });

  flushList(lines.length);
  if (inCode && codeLines.length > 0) {
    blocks.push(
      <pre
        key="code-tail"
        className="p-4 bg-[#1E2126] border border-[#343942] rounded-[2px] font-mono text-[13px] text-[#ECEFF4] overflow-x-auto leading-relaxed"
      >
        <code>{codeLines.join('\n')}</code>
      </pre>,
    );
  }

  return <div className="space-y-2.5 max-w-4xl">{blocks}</div>;
}
