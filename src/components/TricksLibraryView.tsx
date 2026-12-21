import React, { useMemo, useState } from 'react';
import { ArrowUpLeft, Bookmark, BookmarkCheck, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { CHAPTERS, CHAPTER_MAP, MATH_TRICKS } from '../data/curriculum';
import { UI_COPY } from '../data/i18n';
import type { ChapterId, Dialect } from '../types';
import { MathText } from './MathText';

interface TricksLibraryViewProps {
  dialect: Dialect;
  bookmarkedTrickIds: string[];
  onToggleBookmarkTrick: (id: string) => void;
  onPracticeInSolver: (query: string) => void;
}

export const TricksLibraryView: React.FC<TricksLibraryViewProps> = ({
  dialect,
  bookmarkedTrickIds,
  onToggleBookmarkTrick,
  onPracticeInSolver,
}) => {
  const t = UI_COPY[dialect];
  const [selectedChapter, setSelectedChapter] = useState<'all' | ChapterId>('all');
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const bookmarkedSet = useMemo(() => new Set(bookmarkedTrickIds), [bookmarkedTrickIds]);

  const filteredTricks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MATH_TRICKS.filter((trick) => {
      if (selectedChapter !== 'all' && trick.chapter !== selectedChapter) return false;
      if (!q) return true;
      return (
        trick.title.toLowerCase().includes(q) ||
        trick.englishTag.toLowerCase().includes(q) ||
        trick.whenToUse.toLowerCase().includes(q) ||
        trick.formula.toLowerCase().includes(q)
      );
    });
  }, [selectedChapter, search]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-[#0B6E52] dark:text-[#34D399]">
              {t.tricksKicker(MATH_TRICKS.length)}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1D18] dark:text-[#EFF4F2]">
              {t.tricksTitle}
            </h2>
            <p className="text-sm text-[#44564F] dark:text-[#A8B9B2] leading-relaxed">
              {t.tricksDesc}
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#5E7169] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.tricksSearch}
              className="w-full min-h-[44px] rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] ps-10 pe-4 text-sm text-[#0F1D18] dark:text-[#EFF4F2] placeholder:text-[#5E7169] focus:outline-none focus:border-[#0B6E52] dark:focus:border-[#16A377]"
            />
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label={t.allChapters}
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedChapter === 'all'}
            onClick={() => setSelectedChapter('all')}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              selectedChapter === 'all'
                ? 'bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] border-transparent'
                : 'bg-white dark:bg-[#121B18] text-[#44564F] dark:text-[#A8B9B2] border-[#DCE3DF] dark:border-[#24332E] hover:border-[#0B6E52] dark:hover:border-[#16A377]'
            }`}
          >
            {t.allChapters}
          </button>
          {CHAPTERS.map((ch) => {
            const active = selectedChapter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedChapter(ch.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] border-transparent'
                    : 'bg-white dark:bg-[#121B18] text-[#44564F] dark:text-[#A8B9B2] border-[#DCE3DF] dark:border-[#24332E] hover:border-[#0B6E52] dark:hover:border-[#16A377]'
                }`}
              >
                {ch.number}. {ch.shortTitle}
              </button>
            );
          })}
        </div>

        {filteredTricks.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] py-16 px-6 text-center space-y-2">
            <p className="text-base font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
              {t.tricksEmptyTitle}
            </p>
            <p className="text-sm text-[#5E7169] dark:text-[#849890]">{t.tricksEmptyDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {filteredTricks.map((trick) => {
              const chapter = CHAPTER_MAP[trick.chapter];
              const isBookmarked = bookmarkedSet.has(trick.id);
              const isExpanded = Boolean(expandedIds[trick.id]);

              return (
                <article
                  key={trick.id}
                  className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5E7169] dark:text-[#849890]">
                          <span>
                            {chapter.number} · {chapter.shortTitle}
                          </span>
                          <span aria-hidden="true">/</span>
                          <span dir="ltr" className="font-mono text-[11px]">
                            {trick.englishTag}
                          </span>
                        </div>
                        <h3 className="font-display text-base sm:text-[17px] font-bold text-[#0F1D18] dark:text-[#EFF4F2] leading-snug">
                          <MathText text={trick.title} />
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleBookmarkTrick(trick.id)}
                        aria-label={isBookmarked ? t.saved : t.save}
                        aria-pressed={isBookmarked}
                        className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl transition-colors shrink-0 cursor-pointer ${
                          isBookmarked
                            ? 'bg-[#EAF6F1] dark:bg-[#0E2920] text-[#0B6E52] dark:text-[#34D399]'
                            : 'text-[#5E7169] hover:bg-[#ECF1EE] dark:hover:bg-[#192521]'
                        }`}
                      >
                        {isBookmarked ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    <div className="rounded-xl bg-[#F4F7F5] dark:bg-[#0D1412] px-4 py-3 text-[#0F1D18] dark:text-[#EFF4F2] overflow-x-auto">
                      <MathText text={trick.formula} />
                    </div>

                    <p className="text-sm leading-relaxed text-[#35463F] dark:text-[#C4D2CC]">
                      <MathText text={trick.whenToUse} />
                    </p>

                    {isExpanded && (
                      <div className="pt-3 border-t border-[#ECF1EE] dark:border-[#1E2B26] space-y-2.5 text-sm animate-fade-up">
                        <div className="text-xs font-semibold text-[#5E7169] dark:text-[#849890]">
                          {t.exampleLabel}{' '}
                          <MathText
                            text={trick.examplePrompt}
                            className="text-[#0F1D18] dark:text-[#EFF4F2] font-medium"
                          />
                        </div>
                        <ol className="space-y-1.5 text-[#35463F] dark:text-[#C4D2CC]">
                          {trick.exampleSteps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="font-mono text-xs tabular-nums text-[#5E7169] pt-0.5 shrink-0">
                                {i + 1}.
                              </span>
                              <span>
                                <MathText text={step} />
                              </span>
                            </li>
                          ))}
                        </ol>
                        <div className="rounded-xl bg-[#EAF6F1] dark:bg-[#0E2920] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#09523D] dark:text-[#6EE7B7]">
                            {t.answerLabel}
                          </span>
                          <span className="font-semibold text-sm text-[#073B2C] dark:text-[#ECFDF5]">
                            <MathText text={trick.exampleAnswer} />
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#ECF1EE] dark:border-[#1E2B26] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpand(trick.id)}
                      aria-expanded={isExpanded}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B6E52] dark:text-[#34D399] hover:bg-[#EAF6F1] dark:hover:bg-[#0E2920] transition-colors cursor-pointer"
                    >
                      <span>{isExpanded ? t.hideExample : t.showExample}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onPracticeInSolver(trick.practiceQuery)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] hover:text-[#0F1D18] dark:hover:text-[#EFF4F2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer"
                    >
                      <span>{t.tryInSolver}</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
