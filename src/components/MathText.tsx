import React, { useMemo } from 'react';
import katex from 'katex';
import { BookOpen, CheckCircle2, ClipboardList, ShieldAlert, HelpCircle, Lightbulb, Replace, Scale } from 'lucide-react';

/** Kurdish / Arabic lines go right-to-left, English and pure math lines left-to-right. */
export function textDirection(text: string): 'rtl' | 'ltr' {
  const plain = text.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g, ' ');
  const arabic = (plain.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFEFF]/g) ?? []).length;
  const latin = (plain.match(/[A-Za-z]/g) ?? []).length;
  if (arabic === 0 && latin === 0) return /\$/.test(text) ? 'ltr' : 'rtl';
  return arabic >= latin * 0.4 ? 'rtl' : 'ltr';
}

/** Paint every variable x red, leaving commands such as \text{...} or \exp untouched. */
export function colorX(tex: string): string {
  return tex.replace(
    /\\(?:text[a-z]*|mathrm|operatorname|begin|end)\s*\{[^{}]*\}|\\[a-zA-Z]+|x/g,
    (token) => (token === 'x' ? '{\\textcolor{#E11D48}{x}}' : token),
  );
}

function renderKatexSafe(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(colorX(tex.trim()), {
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
  subjectName: string | null;
  trickName: string | null;
  bodyLines: string[];
  finalAnswer: string | null;
}

const SUBJECT_LINE = /^بابەت\s*[:：]\s*(.+)$/u;
const TRICK_LINE = /^(?:فەن|فەنەکە|فێڵ|ڕێگا|ڕێگاکە|ڕێک)\s*[:：]\s*(.+)$/u;
const LAW_LINE = /^(یاسا|ڕێسا|یاسایا)\s*[:：]\s*(.*)$/u;
const SUBST_LINE = /^(جێگرتنەوە|دانان)\s*[:：]\s*(.*)$/u;
const HOW_LINE = /^(چۆن|چاوا)\s*[:：]\s*(.*)$/u;
const GIVEN_LINE = /^(دراوەکان|دراو|داواکراو|خواستی)\s*[:：]\s*(.*)$/u;
const NUMBERS_LINE = /^(ژمارەکان)\s*[:：]\s*(.*)$/u;
const NOTE_LINE = /^(ئاگادار بە|ئاگەهدار بە|دڵنیابوونەوە|پشتراستکرن)\s*[:：]\s*(.*)$/u;
const ANSWER_LINE = /^«?(?:وەڵام(?:ی کۆتایی)?|بەرسڤ(?:ا دووماهیکێ)?)\s*[:：]\s*(.+?)»?$/u;
const WHY_TRICK_LINE = /^(بۆچی(?: ئەم| ئەڤ)? ?فەنە?)\s*[:：]\s*(.*)$/u;
const BECAUSE_LINE = /^(چونکە|چونکی|چونکێ|لەبەر ئەوەی|Because)\s*[:：]\s*(.*)$/iu;

function plainLine(line: string): string {
  return line.trim().replace(/\*\*/g, '').replace(/^#+\s*/, '').replace(/^[-•]\s+/, '');
}

export function parseSolutionText(raw: string): ParsedSolution {
  // Normalize lines while preserving display math blocks $$...$$ together
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const subjects: string[] = [];
  const tricks: string[] = [];
  const answers: string[] = [];
  for (const line of lines) {
    const p = plainLine(line);
    const s = p.match(SUBJECT_LINE);
    const t = p.match(TRICK_LINE);
    const a = p.match(ANSWER_LINE);
    if (s) subjects.push(s[1].trim());
    if (t) tricks.push(t[1].trim());
    if (a) answers.push(a[1].trim());
  }

  const bodyLines: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || /^-{3,}$/.test(trimmed)) continue;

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

  return {
    subjectName: subjects[0] ?? null,
    trickName: tricks[0] ?? null,
    bodyLines,
    finalAnswer: answers[answers.length - 1] ?? null,
  };
}

interface SolutionCardBodyProps {
  text: string;
  methodLabel?: string;
  finalAnswerLabel?: string;
  dialect?: 'sorani' | 'badini';
}

interface CalloutProps {
  tone: string;
  icon: React.ReactNode;
  label: string;
  text: string;
}

const Callout: React.FC<CalloutProps> = ({ tone, icon, label, text }) => (
  <div dir={textDirection(`${label} ${text}`)} className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 ${tone}`}>
    <span className="shrink-0 mt-1">{icon}</span>
    <div className="min-w-0 flex-1">
      <span className="font-bold me-1.5">{label}:</span>
      <span className="text-[#1A2B24] dark:text-[#DCE6E1]">
        <MathText text={text} />
      </span>
    </div>
  </div>
);

const COLOR_LEGEND_ITEMS = {
  sorani: [
    { dot: 'bg-[#0284C7] dark:bg-[#38BDF8]', label: 'هاتوو لە پرسیار' },
    { dot: 'bg-[#D97706] dark:bg-[#FBBF24]', label: 'گواستراوە / نیشانە گۆڕاو' },
    { dot: 'bg-[#7C3AED] dark:bg-[#C084FC]', label: 'پیت / گۆڕاو' },
    { dot: 'bg-[#059669] dark:bg-[#34D399]', label: 'ئەنجامی نوێ' },
  ],
  badini: [
    { dot: 'bg-[#0284C7] dark:bg-[#38BDF8]', label: 'ژ پرسیارێ هاتی' },
    { dot: 'bg-[#D97706] dark:bg-[#FBBF24]', label: 'ڤەگوهاستی / گوهۆڕی' },
    { dot: 'bg-[#7C3AED] dark:bg-[#C084FC]', label: 'پیت / گۆڕاو' },
    { dot: 'bg-[#059669] dark:bg-[#34D399]', label: 'ئەنجامێ نوو' },
  ],
};

export const SolutionCardBody: React.FC<SolutionCardBodyProps> = ({
  text,
  finalAnswerLabel = 'وەڵام',
  dialect = 'sorani',
}) => {
  const parsed = useMemo(() => parseSolutionText(text), [text]);
  const hasColors = useMemo(
    () => /#(?:0284[Cc]7|[Dd]97706|7[Cc]3[Aa][Ee][Dd]|059669)/.test(text),
    [text],
  );

  return (
    <div className="space-y-3 text-[15px] leading-[1.9] text-[#1A2B24] dark:text-[#DCE6E1]">
      {hasColors && (
        <div
          dir="rtl"
          className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl bg-[#F4F7F5] dark:bg-[#0E1613] border border-[#E4EAE7] dark:border-[#202E29] px-3 py-2 text-[11px] font-medium text-[#44564F] dark:text-[#A8B9B2]"
        >
          {COLOR_LEGEND_ITEMS[dialect].map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.dot}`} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}
      {parsed.bodyLines.map((line, idx) => {
        const plain = plainLine(line);
        let m: RegExpMatchArray | null;

        if ((m = plain.match(SUBJECT_LINE))) {
          return (
            <div key={idx} dir="rtl" className="flex pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F46E5] text-white px-3.5 py-1 text-xs font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                {m[1]}
              </span>
            </div>
          );
        }
        // Names of tricks are never shown, including in older saved answers
        if (TRICK_LINE.test(plain) || WHY_TRICK_LINE.test(plain)) return null;
        if ((m = plain.match(LAW_LINE))) {
          return (
            <Callout key={idx} label={m[1]} text={m[2]} icon={<Scale className="w-4 h-4" />}
              tone="border-[#FCD34D] dark:border-[#7C5A0B] bg-[#FFF8E1] dark:bg-[#2B210A] text-[#8A5A00] dark:text-[#FCD34D]" />
          );
        }
        if ((m = plain.match(NUMBERS_LINE))) {
          return (
            <div key={idx} dir="rtl" className="rounded-xl border border-[#7DD3FC] dark:border-[#075985] bg-[#F0F9FF] dark:bg-[#082033] px-3.5 py-2.5">
              <div className="text-xs font-bold text-[#0369A1] dark:text-[#7DD3FC] mb-1.5">{m[1]}</div>
              <div className="flex flex-wrap gap-2">
                {m[2].split(/[؛;]/).map((n) => n.trim()).filter(Boolean).map((n, j) => (
                  <span key={j} dir={textDirection(n)} className="rounded-lg bg-white dark:bg-[#0B110F] border border-[#BAE6FD] dark:border-[#0C4A6E] px-2.5 py-1">
                    <MathText text={n} />
                  </span>
                ))}
              </div>
            </div>
          );
        }
        if ((m = plain.match(GIVEN_LINE))) {
          return (
            <Callout key={idx} label={m[1]} text={m[2]} icon={<ClipboardList className="w-4 h-4" />}
              tone="border-[#A5F3FC] dark:border-[#155E75] bg-[#ECFEFF] dark:bg-[#082F36] text-[#0E7490] dark:text-[#67E8F9]" />
          );
        }
        if ((m = plain.match(NOTE_LINE))) {
          return (
            <Callout key={idx} label={m[1]} text={m[2]} icon={<ShieldAlert className="w-4 h-4" />}
              tone="border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2C1010] text-[#B91C1C] dark:text-[#FCA5A5]" />
          );
        }
        if ((m = plain.match(HOW_LINE))) {
          return (
            <Callout key={idx} label={m[1]} text={m[2]} icon={<Lightbulb className="w-4 h-4" />}
              tone="border-[#BFDBFE] dark:border-[#1E3A5F] bg-[#EFF6FF] dark:bg-[#0D1B2E] text-[#1D4ED8] dark:text-[#93C5FD]" />
          );
        }
        if ((m = plain.match(SUBST_LINE))) {
          return (
            <Callout key={idx} label={m[1]} text={m[2]} icon={<Replace className="w-4 h-4" />}
              tone="border-[#FBCFE8] dark:border-[#6B2148] bg-[#FDF2F8] dark:bg-[#2A0F1E] text-[#BE185D] dark:text-[#F9A8D4]" />
          );
        }
        if ((m = plain.match(BECAUSE_LINE))) {
          return (
            <Callout key={idx} label={m[1]} text={m[2]} icon={<HelpCircle className="w-4 h-4" />}
              tone="border-[#DDD6FE] dark:border-[#3B2A6B] bg-[#F5F3FF] dark:bg-[#1A1230] text-[#6D28D9] dark:text-[#C4B5FD]" />
          );
        }
        if ((m = plain.match(ANSWER_LINE))) {
          return (
            <div key={idx} dir={textDirection(plain)} className="rounded-xl border-2 border-[#34D399] dark:border-[#1C4E3D] bg-[#E7F8F0] dark:bg-[#0E2920] px-4 py-3 flex flex-wrap items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#0B8A64] dark:text-[#6EE7B7]" />
              <span className="text-sm font-bold text-[#09523D] dark:text-[#6EE7B7]">{finalAnswerLabel}:</span>
              <div className="text-base font-bold text-[#073B2C] dark:text-[#ECFDF5] min-w-0 overflow-x-auto overflow-y-hidden py-1">
                <MathText text={m[1]} />
              </div>
            </div>
          );
        }

        const numbered = line.match(/^(\d+|[٠-٩]+)[.)]\s+([\s\S]+)$/);
        if (numbered) {
          return (
            <div key={idx} dir={textDirection(numbered[2])} className="flex items-start gap-3">
              <span className="mt-1 w-6 h-6 rounded-full bg-[#0B6E52] text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
                {numbered[1]}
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
            <div key={idx} dir={textDirection(bulleted[1])} className="flex items-start gap-3">
              <span className="mt-3 w-1.5 h-1.5 rounded-full bg-[#0B6E52] shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <MathText text={bulleted[1]} />
              </div>
            </div>
          );
        }
        return (
          <div key={idx} dir={textDirection(line)} className="min-w-0 text-start">
            <MathText text={line.replace(/^#+\s*/, '')} />
          </div>
        );
      })}
    </div>
  );
};
