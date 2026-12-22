import React, { useState } from 'react';
import { ArrowUpLeft, Bookmark, BookmarkCheck, ChevronDown, ChevronUp, Compass } from 'lucide-react';
import { CHAPTERS, MATH_TRICKS } from '../data/curriculum';
import { GUIDE_RULES, GUIDE_SUBJECTS, MATH_BADINI, type GuideSubject } from '../data/guide';
import type { ChapterId, Dialect, SubjectId } from '../types';
import { MathText, textDirection } from './MathText';

interface TricksLibraryViewProps {
  dialect: Dialect;
  bookmarkedTrickIds: string[];
  onToggleBookmarkTrick: (id: string) => void;
  onPracticeInSolver: (query: string, subject?: SubjectId) => void;
}

interface Card {
  id: string;
  title: string;
  rule: string;
  how: string;
  example: string;
  steps: string[];
  practice: string;
}

export const TricksLibraryView: React.FC<TricksLibraryViewProps> = ({
  dialect,
  bookmarkedTrickIds,
  onToggleBookmarkTrick,
  onPracticeInSolver,
}) => {
  const [subject, setSubject] = useState<GuideSubject>('math');
  const [chapter, setChapter] = useState<'all' | ChapterId>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const badini = dialect === 'badini';
  const practiceFor = (title: string, name: string) =>
    badini
      ? `پرسیارەکا ڕاهێنانێ ژ ${name} ل سەر «${title}» بدە و گاڤ ب گاڤ شیکار بکە.`
      : `پرسیارێکی ڕاهێنانی ${name} لەسەر «${title}» بدە و هەنگاو بە هەنگاو شی بکەوە.`;
  const name = GUIDE_SUBJECTS.find((s) => s.id === subject)!.label[dialect];

  const cards: Card[] =
    subject === 'math'
      ? MATH_TRICKS.filter((tr) => chapter === 'all' || tr.chapter === chapter).map((tr) => {
          const title = badini && MATH_BADINI[tr.id] ? MATH_BADINI[tr.id][0] : tr.title.replace(/^فەنی /, '');
          return {
            id: tr.id,
            title,
            rule: tr.formula,
            how: badini && MATH_BADINI[tr.id] ? MATH_BADINI[tr.id][1] : tr.whenToUse,
            example: tr.examplePrompt,
            steps: [...tr.exampleSteps, `${badini ? 'بەرسڤ' : 'وەڵام'}: ${tr.exampleAnswer}`],
            practice: practiceFor(title, name),
          };
        })
      : GUIDE_RULES.filter((r) => r.subject === subject).map((r) => ({
          id: `${r.subject}-${r.title.sorani}`,
          title: r.title[dialect],
          rule: r.rule,
          how: r.how[dialect],
          example: r.example,
          steps: r.steps.map((s) => s[dialect]),
          practice: practiceFor(r.title[dialect], name),
        }));

  return (
    <div dir="rtl" className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-6 h-6 text-[#4F46E5]" />
          <h2 className="font-display text-xl font-bold">{badini ? 'ڕێبەر' : 'ڕابەر'}</h2>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {GUIDE_SUBJECTS.map(({ id, label, Icon, tone }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubject(id)}
              aria-pressed={subject === id}
              className={`rounded-2xl border-2 p-2 flex flex-col items-center gap-1.5 bg-white dark:bg-[#121B18] cursor-pointer active:scale-95 transition-transform ${
                subject === id ? 'border-[#4F46E5]' : 'border-transparent'
              }`}
            >
              <span className={`w-10 h-10 rounded-xl text-white inline-flex items-center justify-center ${tone}`}>
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold">{label[dialect]}</span>
            </button>
          ))}
        </div>

        {subject === 'math' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {[{ id: 'all' as const, shortTitle: badini ? 'هەمی' : 'هەموو' }, ...CHAPTERS].map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChapter(ch.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  chapter === ch.id ? 'bg-[#0B6E52] text-white' : 'bg-white dark:bg-[#121B18]'
                }`}
              >
                {ch.shortTitle}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cards.map((card) => {
            const marked = bookmarkedTrickIds.includes(card.id);
            const open = openId === card.id;
            return (
              <article key={card.id} className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-4 space-y-3 h-fit">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#4F46E5] dark:text-[#A5B4FC]">
                    <MathText text={card.title} />
                  </h3>
                  {subject === 'math' && (
                    <button type="button" onClick={() => onToggleBookmarkTrick(card.id)} aria-label={badini ? 'هەلگرتن' : 'پاشەکەوت'} className="w-9 h-9 shrink-0 inline-flex items-center justify-center cursor-pointer text-[#0B6E52]">
                      {marked ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                    </button>
                  )}
                </div>
                <div dir={textDirection(card.rule)} className="rounded-xl bg-[#FFF8E1] dark:bg-[#2B210A] px-3 py-2 overflow-x-auto">
                  <MathText text={card.rule} />
                </div>
                <p className="text-sm leading-relaxed">
                  <MathText text={card.how} />
                </p>

                {open && (
                  <div className="space-y-2 text-sm border-t border-[#ECF1EE] dark:border-[#1E2B26] pt-3">
                    <div dir={textDirection(card.example)} className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                      <MathText text={card.example} />
                    </div>
                    {card.steps.map((step, i) => (
                      <div key={i} dir={textDirection(step)} className="flex items-start gap-2">
                        <span className="w-5 h-5 mt-0.5 rounded-full bg-[#0B6E52] text-white text-[11px] inline-flex items-center justify-center shrink-0">{i + 1}</span>
                        <span className="min-w-0">
                          <MathText text={step} />
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => setOpenId(open ? null : card.id)} aria-expanded={open} className="min-h-[38px] inline-flex items-center gap-1 text-xs font-bold text-[#0B6E52] dark:text-[#34D399] cursor-pointer">
                    {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {badini ? 'نموونە' : 'نموونە'}
                  </button>
                  <button type="button" onClick={() => onPracticeInSolver(card.practice, subject)} className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] text-white px-3 text-xs font-bold cursor-pointer">
                    {badini ? 'ڕاهێنان' : 'ڕاهێنان'}
                    <ArrowUpLeft className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
