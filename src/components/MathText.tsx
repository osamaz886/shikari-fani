import React, { useMemo } from 'react';
import katex from 'katex';

function renderKatexSafe(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    return tex;
  }
}

interface MathSegment {
  type: 'text' | 'inline-math' | 'display-math';
  value: string;
}

function tokenizeMath(input: string): MathSegment[] {
  const segments: MathSegment[] = [];
  // Matches $$...$$, \[...\], $...$, \(...\)
  const regex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\.|[^$\\\n])+\$|\\\([\s\S]+?\\\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('$$') && token.endsWith('$$')) {
      segments.push({ type: 'display-math', value: token.slice(2, -2) });
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      segments.push({ type: 'display-math', value: token.slice(2, -2) });
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      segments.push({ type: 'inline-math', value: token.slice(2, -2) });
    } else {
      segments.push({ type: 'inline-math', value: token.slice(1, -1) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return segments;
}

function renderInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  // Simple safe **bold** and `code` parser returning React nodes (never raw HTML)
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;

  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(text.slice(last, m.index));
    }
    const tok = m[0];
    if (tok.startsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
          {tok.slice(2, -2)}
        </strong>,
      );
    } else {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          dir="ltr"
          className="font-mono text-[0.9em] px-1.5 py-0.5 rounded bg-[#ECF1EE] dark:bg-[#192521] text-[#0F1D18] dark:text-[#EFF4F2]"
        >
          {tok.slice(1, -1)}
        </code>,
      );
    }
    last = regex.lastIndex;
  }

  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts;
}

interface MathTextProps {
  text: string;
  className?: string;
}

export const MathText: React.FC<MathTextProps> = ({ text, className = '' }) => {
  const segments = useMemo(() => tokenizeMath(text), [text]);

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === 'display-math') {
          const html = renderKatexSafe(seg.value, true);
          return (
            <span
              key={i}
              className="block katex-display-wrap my-2 text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        if (seg.type === 'inline-math') {
          const html = renderKatexSafe(seg.value, false);
          return (
            <span
              key={i}
              className="katex-inline-wrap"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return <React.Fragment key={i}>{renderInlineMarkdown(seg.value, `s${i}`)}</React.Fragment>;
      })}
    </span>
  );
};

export interface ParsedSolution {
  trickName: string | null;
  bodyLines: string[];
  finalAnswer: string | null;
}

export function parseSolutionText(raw: string): ParsedSolution {
  // Normalize lines while preserving display math blocks $$...$$ together
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let trickName: string | null = null;
  let finalAnswer: string | null = null;
  const bodyLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    if (
      !trickName &&
      /^(?:\*\*)?(?:فەن|فەنەکە|فێڵ|ڕێگا|ڕێگاکە|ڕێک|بابەت)\s*[:：]\s*(.+?)(?:\*\*)?$/u.test(trimmed)
    ) {
      const m = trimmed.match(/^(?:\*\*)?(?:فەن|فەنەکە|فێڵ|ڕێگا|ڕێگاکە|ڕێک|بابەت)\s*[:：]\s*(.+?)(?:\*\*)?$/u);
      if (m && m[1]) {
        trickName = m[1].replace(/^\*\*|\*\*$/g, '').trim();
        continue;
      }
    }

    if (
      /^(?:\*\*)?(?:«)?(?:وەڵام(?:ی کۆتایی)?|بەرسڤ(?:ا دووماهیکێ)?)\s*[:：]\s*(.+?)(?:»)?(?:\*\*)?$/u.test(
        trimmed,
      )
    ) {
      const m = trimmed.match(
        /^(?:\*\*)?(?:«)?(?:وەڵام(?:ی کۆتایی)?|بەرسڤ(?:ا دووماهیکێ)?)\s*[:：]\s*(.+?)(?:»)?(?:\*\*)?$/u,
      );
      if (m && m[1]) {
        finalAnswer = m[1].replace(/^\*\*|\*\*$/g, '').replace(/^«|»$/g, '').trim();
        continue;
      }
    }

    // Merge multi-line $$ ... $$ display block into one string
    if (trimmed === '$$') {
      const block = ['$$'];
      i++;
      while (i < lines.length) {
        block.push(lines[i]);
        if (lines[i].trim() === '$$') break;
        i++;
      }
      bodyLines.push(block.join('\n'));
      continue;
    }

    bodyLines.push(trimmed);
  }

  return { trickName, bodyLines, finalAnswer };
}

interface SolutionCardBodyProps {
  text: string;
  methodLabel?: string;
  finalAnswerLabel?: string;
}

export const SolutionCardBody: React.FC<SolutionCardBodyProps> = ({
  text,
  methodLabel = 'ڕێگای شیکار',
  finalAnswerLabel = 'وەڵامی کۆتایی',
}) => {
  const parsed = useMemo(() => parseSolutionText(text), [text]);

  return (
    <div className="space-y-3 text-[15px] leading-[1.75] text-[#1A2B24] dark:text-[#DCE6E1]">
      {parsed.trickName && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#0B6E52] dark:text-[#34D399] font-medium">
          <span>{methodLabel}</span>
          <span aria-hidden="true" className="text-[#8FA39A] dark:text-[#4D635B]">
            ·
          </span>
          <MathText text={parsed.trickName} className="text-[#0F1D18] dark:text-[#EFF4F2] font-semibold" />
        </div>
      )}

      {parsed.bodyLines.length > 0 && (
        <div className="space-y-2.5">
          {parsed.bodyLines.map((line, idx) => {
            const numbered = line.match(/^(\d+|[٠-٩]+)[.)]\s+([\s\S]+)$/);
            if (numbered) {
              return (
                <div key={idx} className="flex items-start gap-3">
                  <span className="font-mono text-xs tabular-nums text-[#5E7169] dark:text-[#849890] pt-1.5 w-5 shrink-0 text-center">
                    {numbered[1]}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <MathText text={numbered[2]} />
                  </div>
                </div>
              );
            }
            const bulleted = line.match(/^[-•*]\s+([\s\S]+)$/);
            if (bulleted) {
              return (
                <div key={idx} className="flex items-start gap-3">
                  <span className="text-[#5E7169] dark:text-[#849890] pt-0.5 shrink-0" aria-hidden="true">
                    –
                  </span>
                  <div className="min-w-0 flex-1">
                    <MathText text={bulleted[1]} />
                  </div>
                </div>
              );
            }
            return (
              <div key={idx} className="min-w-0">
                <MathText text={line} />
              </div>
            );
          })}
        </div>
      )}

      {parsed.finalAnswer && (
        <div className="mt-4 rounded-xl border border-[#B6DFCE] dark:border-[#1C4E3D] bg-[#EAF6F1] dark:bg-[#0E2920] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#09523D] dark:text-[#6EE7B7]">
            {finalAnswerLabel}
          </span>
          <div className="text-base font-semibold text-[#073B2C] dark:text-[#ECFDF5] min-w-0 overflow-x-auto">
            <MathText text={parsed.finalAnswer} />
          </div>
        </div>
      )}
    </div>
  );
};
