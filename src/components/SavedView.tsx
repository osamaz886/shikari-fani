import React, { useMemo, useState } from 'react';
import { ArrowUpLeft, Bookmark, Check, Copy, Search, Trash2 } from 'lucide-react';
import { CHAPTER_MAP, MATH_TRICKS } from '../data/curriculum';
import { SUBJECT_MAP, UI_COPY } from '../data/i18n';
import type { Dialect, SavedSolution, TabId } from '../types';
import { MathText, SolutionCardBody } from './MathText';

interface SavedViewProps {
  dialect: Dialect;
  savedSolutions: SavedSolution[];
  bookmarkedTrickIds: string[];
  onDeleteSolution: (id: string) => void;
  onRemoveTrickBookmark: (id: string) => void;
  onNavigate: (tab: TabId) => void;
  onPracticeInSolver: (query: string) => void;
}

function formatDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric' }).format(new Date(ts));
  } catch {
    return '';
  }
}

export const SavedView: React.FC<SavedViewProps> = ({
  dialect,
  savedSolutions,
  bookmarkedTrickIds,
  onDeleteSolution,
  onRemoveTrickBookmark,
  onNavigate,
  onPracticeInSolver,
}) => {
  const t = UI_COPY[dialect];
  const [subTab, setSubTab] = useState<'solutions' | 'tricks'>('solutions');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const bookmarkedTricks = useMemo(() => {
    const set = new Set(bookmarkedTrickIds);
    return MATH_TRICKS.filter((tr) => set.has(tr.id));
  }, [bookmarkedTrickIds]);

  const filteredSolutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...savedSolutions].sort((a, b) => b.savedAt - a.savedAt);
    if (!q) return sorted;
    return sorted.filter(
      (s) =>
        s.question.toLowerCase().includes(q) ||
        s.answer.toLowerCase().includes(q) ||
        (s.trickName ?? '').toLowerCase().includes(q),
    );
  }, [savedSolutions, search]);

  const filteredTricks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bookmarkedTricks;
    return bookmarkedTricks.filter(
      (tr) =>
        tr.title.toLowerCase().includes(q) ||
        tr.whenToUse.toLowerCase().includes(q) ||
        tr.englishTag.toLowerCase().includes(q),
    );
  }, [bookmarkedTricks, search]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#0B6E52] dark:text-[#34D399]">
              {t.savedKicker}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1D18] dark:text-[#EFF4F2]">
              {t.savedTitle}
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E8EEEB] dark:bg-[#15201C] border border-[#DCE3DF] dark:border-[#24332E] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setSubTab('solutions')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                subTab === 'solutions'
                  ? 'bg-white dark:bg-[#0B110F] text-[#0B6E52] dark:text-[#34D399] shadow-xs'
                  : 'text-[#44564F] dark:text-[#A8B9B2]'
              }`}
            >
              {t.savedSolutionsTab} ({savedSolutions.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('tricks')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                subTab === 'tricks'
                  ? 'bg-white dark:bg-[#0B110F] text-[#0B6E52] dark:text-[#34D399] shadow-xs'
                  : 'text-[#44564F] dark:text-[#A8B9B2]'
              }`}
            >
              {t.savedTricksTab} ({bookmarkedTricks.length})
            </button>
          </div>
        </div>

        {(savedSolutions.length > 0 || bookmarkedTricks.length > 0) && (
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#5E7169] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.savedSearch}
              className="w-full min-h-[42px] rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] ps-10 pe-4 text-sm text-[#0F1D18] dark:text-[#EFF4F2] placeholder:text-[#5E7169] focus:outline-none focus:border-[#0B6E52] dark:focus:border-[#16A377]"
            />
          </div>
        )}

        {subTab === 'solutions' ? (
          filteredSolutions.length === 0 ? (
            <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] py-16 px-6 text-center space-y-3">
              <Bookmark className="w-6 h-6 text-[#8FA39A] mx-auto" />
              <h3 className="text-base font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
                {savedSolutions.length === 0 ? t.savedEmptySolTitle : t.noResults}
              </h3>
              <p className="text-sm text-[#5E7169] dark:text-[#849890] max-w-sm mx-auto">
                {t.savedEmptySolDesc}
              </p>
              {savedSolutions.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('solver')}
                  className="mt-2 min-h-[42px] inline-flex items-center justify-center rounded-xl bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] px-5 py-2 text-xs font-semibold cursor-pointer"
                >
                  {t.goToSolver}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSolutions.map((item) => {
                const itemT = UI_COPY[item.dialect ?? dialect];
                const subjLabel = item.subject ? SUBJECT_MAP[item.subject]?.label[dialect] : null;
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-[#5E7169] dark:text-[#849890] flex flex-wrap items-center gap-2 tabular-nums">
                          {subjLabel && (
                            <>
                              <span>{subjLabel}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{itemT.modes[item.mode].label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(item.savedAt)}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#0F1D18] dark:text-[#EFF4F2] break-words">
                          <MathText text={item.question} />
                        </h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopy(item.id, item.answer)}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#5E7169] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] cursor-pointer"
                          aria-label={t.copy}
                        >
                          {copiedId === item.id ? (
                            <Check className="w-4 h-4 text-[#0B6E52] dark:text-[#34D399]" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSolution(item.id)}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#5E7169] hover:text-[#992B24] dark:hover:text-[#FCA5A5] hover:bg-[#FDF0EF] dark:hover:bg-[#2C1312] cursor-pointer"
                          aria-label={t.deleteChat}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-[#ECF1EE] dark:border-[#1E2B26]">
                      <SolutionCardBody
                        text={item.answer}
                        methodLabel={itemT.methodLabel}
                        finalAnswerLabel={itemT.finalAnswerLabel}
                      />
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : filteredTricks.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] py-16 px-6 text-center space-y-3">
            <Bookmark className="w-6 h-6 text-[#8FA39A] mx-auto" />
            <h3 className="text-base font-semibold text-[#0F1D18] dark:text-[#EFF4F2]">
              {bookmarkedTricks.length === 0 ? t.savedEmptyTrickTitle : t.noResults}
            </h3>
            <p className="text-sm text-[#5E7169] dark:text-[#849890] max-w-sm mx-auto">
              {t.savedEmptyTrickDesc}
            </p>
            {bookmarkedTricks.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate('tricks')}
                className="mt-2 min-h-[42px] inline-flex items-center justify-center rounded-xl bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] px-5 py-2 text-xs font-semibold cursor-pointer"
              >
                {t.openTricks}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTricks.map((trick) => {
              const ch = CHAPTER_MAP[trick.chapter];
              return (
                <article
                  key={trick.id}
                  className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="text-xs text-[#5E7169] dark:text-[#849890]">
                        {ch.number} · {ch.shortTitle}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
                        <MathText text={trick.title} />
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveTrickBookmark(trick.id)}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-[#5E7169] hover:text-[#992B24] dark:hover:text-[#FCA5A5] cursor-pointer"
                      aria-label={t.deleteChat}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="rounded-xl bg-[#F4F7F5] dark:bg-[#0D1412] px-3.5 py-2.5 overflow-x-auto">
                    <MathText text={trick.formula} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#44564F] dark:text-[#A8B9B2] line-clamp-1">
                      <MathText text={trick.exampleAnswer} />
                    </span>
                    <button
                      type="button"
                      onClick={() => onPracticeInSolver(trick.practiceQuery)}
                      className="min-h-[34px] inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E52] dark:text-[#34D399] whitespace-nowrap cursor-pointer"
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
