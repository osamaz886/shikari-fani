import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { CHAPTERS, CHAPTER_MAP, QUIZ_BANK } from '../data/curriculum';
import { SUBJECT_MAP, SUBJECTS, UI_COPY } from '../data/i18n';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { ChapterId, Dialect, QuizQuestion, QuizStats, SubjectId } from '../types';
import { MathText } from './MathText';

interface QuizViewProps {
  dialect: Dialect;
  stats: QuizStats;
  showTimer: boolean;
  onRecordAnswer: (isCorrect: boolean) => void;
  onAskInSolver: (query: string, subject?: SubjectId) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const QUIZ_SUBJECTS = SUBJECTS.filter((s) => s.id !== 'general');

export const QuizView: React.FC<QuizViewProps> = ({
  dialect,
  stats,
  showTimer,
  onRecordAnswer,
  onAskInSolver,
}) => {
  const t = UI_COPY[dialect];
  const isOnline = useOnlineStatus();

  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('math');
  const [selectedChapter, setSelectedChapter] = useState<'all' | ChapterId>('all');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [aiQuestion, setAiQuestion] = useState<QuizQuestion | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const pool = useMemo(() => {
    if (selectedSubject !== 'math') return [];
    if (selectedChapter === 'all') return QUIZ_BANK;
    return QUIZ_BANK.filter((q) => q.chapter === selectedChapter);
  }, [selectedSubject, selectedChapter]);

  const currentQuestion: QuizQuestion | null =
    aiQuestion ?? (pool.length > 0 ? pool[questionIndex % pool.length] : null);

  const isAnswered = selectedOption !== null;
  const isCorrect =
    isAnswered && currentQuestion !== null && selectedOption === currentQuestion.correctIndex;

  useEffect(() => {
    setQuestionIndex(0);
    setAiQuestion(null);
    setSelectedOption(null);
    setElapsedSec(0);
    setGenError(null);
  }, [selectedSubject, selectedChapter]);

  useEffect(() => {
    if (!showTimer || isAnswered || !currentQuestion) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [showTimer, isAnswered, currentQuestion]);

  const handleChoose = (idx: number) => {
    if (isAnswered || !currentQuestion) return;
    setSelectedOption(idx);
    onRecordAnswer(idx === currentQuestion.correctIndex);
  };

  const handleNext = () => {
    if (selectedSubject !== 'math') {
      void handleGenerateAI();
      return;
    }
    setAiQuestion(null);
    setSelectedOption(null);
    setElapsedSec(0);
    setGenError(null);
    setQuestionIndex((i) => i + 1);
  };

  const handleGenerateAI = async () => {
    if (!isOnline || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: selectedSubject,
          chapter: selectedSubject === 'math' ? selectedChapter : 'all',
          dialect,
        }),
      });
      const data = (await res.json()) as QuizQuestion & { error?: string };
      if (!res.ok) {
        setGenError(
          data.error ||
            (dialect === 'badini'
              ? 'پرسیارا نوو نەهاتە چێکرن.'
              : 'نەتوانرا پرسیاری نوێ دروست بکرێت.'),
        );
        return;
      }
      setAiQuestion(data);
      setSelectedOption(null);
      setElapsedSec(0);
    } catch {
      setGenError(
        dialect === 'badini'
          ? 'پەیوەندی دگەل سێرڤەری نەهاتە کرن.'
          : 'پەیوەندی بە سێرڤەرەوە نەکرا. دەتوانیت پرسیارە بێ ئینتەرنێتەکانی بیرکاری تاقی بکەیتەوە.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#0B6E52] dark:text-[#34D399]">
              {t.quizKicker(QUIZ_BANK.length)}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1D18] dark:text-[#EFF4F2]">
              {t.quizTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerateAI()}
            disabled={!isOnline || generating}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] hover:border-[#0B6E52] dark:hover:border-[#16A377] px-4 py-2 text-xs font-semibold text-[#0F1D18] dark:text-[#EFF4F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.quizGenerating}</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>{t.quizNewAI}</span>
              </>
            )}
          </button>
        </div>

        {/* 4-column stats strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] divide-y lg:divide-y-0 divide-x divide-x-reverse divide-[#ECF1EE] dark:divide-[#1E2B26] overflow-hidden">
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.statAnswered}</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2] mt-1">
              {stats.answered}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.statAccuracy}</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2] mt-1">
              {stats.answered > 0 ? `${accuracy}%` : '—'}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.statStreak}</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[#0B6E52] dark:text-[#34D399] mt-1">
              {stats.streak}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.statBest}</div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2] mt-1">
              {stats.bestStreak}
            </div>
          </div>
        </div>

        {/* Subject filter */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label={t.defaultSubjectLabel}
        >
          {QUIZ_SUBJECTS.map((subj) => {
            const active = selectedSubject === subj.id;
            return (
              <button
                key={subj.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSubject(subj.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017] border-transparent'
                    : 'bg-white dark:bg-[#121B18] text-[#44564F] dark:text-[#A8B9B2] border-[#DCE3DF] dark:border-[#24332E] hover:border-[#0B6E52]'
                }`}
              >
                {subj.label[dialect]}
              </button>
            );
          })}
        </div>

        {/* Math chapter sub-filter */}
        {selectedSubject === 'math' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedChapter('all')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border ${
                selectedChapter === 'all'
                  ? 'bg-[#EAF6F1] dark:bg-[#0E2920] border-[#96CEB8] dark:border-[#1E614B] text-[#073B2C] dark:text-[#A7F3D0]'
                  : 'border-transparent text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#E8EEEB] dark:hover:bg-[#15201C]'
              }`}
            >
              {t.quizMixed}
            </button>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedChapter(ch.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border ${
                  selectedChapter === ch.id
                    ? 'bg-[#EAF6F1] dark:bg-[#0E2920] border-[#96CEB8] dark:border-[#1E614B] text-[#073B2C] dark:text-[#A7F3D0]'
                    : 'border-transparent text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#E8EEEB] dark:hover:bg-[#15201C]'
                }`}
              >
                {ch.shortTitle}
              </button>
            ))}
          </div>
        )}

        {genError && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#F2C0BC] dark:border-[#5E2522] bg-[#FDF0EF] dark:bg-[#2C1312] px-4 py-3 text-xs text-[#992B24] dark:text-[#FCA5A5]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{genError}</span>
          </div>
        )}

        {/* Non-math subject prompt card when no question loaded yet */}
        {!currentQuestion ? (
          <div className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-8 sm:p-12 text-center space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
              {SUBJECT_MAP[selectedSubject].label[dialect]}
            </h3>
            <p className="text-sm text-[#44564F] dark:text-[#A8B9B2] max-w-md mx-auto leading-relaxed">
              {isOnline
                ? dialect === 'badini'
                  ? `دوگمەیا ل خوارێ داگرە بۆ چێکرنا پرسیارەکا نوو یا وەزاری ژ بابەتێ ${SUBJECT_MAP[selectedSubject].label.badini} ب زاراوەیێ بادینی.`
                  : `کرتە لە دوگمەی خوارەوە بکە بۆ دروستکردنی پرسیارێکی نوێی وزاری لە بابەتی ${SUBJECT_MAP[selectedSubject].label.sorani} بە زاراوەی سۆرانی.`
                : t.quizOfflineNote}
            </p>
            <button
              type="button"
              onClick={() => void handleGenerateAI()}
              disabled={!isOnline || generating}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] text-white dark:text-[#052017] px-6 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.quizGenerating}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>{t.quizNewAI}</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <article className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E7169] dark:text-[#849890]">
              <div className="flex items-center gap-2">
                <span className="font-medium text-[#0F1D18] dark:text-[#EFF4F2]">
                  {currentQuestion.chapter
                    ? CHAPTER_MAP[currentQuestion.chapter]?.shortTitle
                    : SUBJECT_MAP[currentQuestion.subject ?? selectedSubject]?.label[dialect]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {currentQuestion.source === 'ai'
                    ? t.newQuestion
                    : `${(questionIndex % pool.length) + 1} / ${pool.length}`}
                </span>
              </div>

              {showTimer && (
                <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#44564F] dark:text-[#A8B9B2]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatSeconds(elapsedSec)}</span>
                </div>
              )}
            </div>

            <div className="text-lg sm:text-xl font-medium leading-[1.9] text-[#0F1D18] dark:text-[#EFF4F2]">
              <MathText text={currentQuestion.prompt} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isRightOption = idx === currentQuestion.correctIndex;

                let stateClasses =
                  'border-[#DCE3DF] dark:border-[#24332E] bg-[#F8FAF9] dark:bg-[#16211D] hover:border-[#0B6E52] dark:hover:border-[#16A377] text-[#0F1D18] dark:text-[#EFF4F2]';

                if (isAnswered) {
                  if (isRightOption) {
                    stateClasses =
                      'border-[#0B6E52] dark:border-[#16A377] bg-[#EAF6F1] dark:bg-[#0E2920] text-[#073B2C] dark:text-[#ECFDF5]';
                  } else if (isSelected) {
                    stateClasses =
                      'border-[#C8473E] dark:border-[#DC6B63] bg-[#FDF0EF] dark:bg-[#2C1312] text-[#7E1F19] dark:text-[#FECACA]';
                  } else {
                    stateClasses =
                      'border-[#E8EEEB] dark:border-[#1C2824] bg-[#F8FAF9] dark:bg-[#111916] text-[#6B7E76] dark:text-[#667B73] opacity-70';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleChoose(idx)}
                    className={`min-h-[58px] rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-start transition-colors ${
                      isAnswered ? 'cursor-default' : 'cursor-pointer'
                    } ${stateClasses}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-xs font-semibold w-7 h-7 rounded-lg bg-white/80 dark:bg-[#0B110F]/60 border border-[#DCE3DF] dark:border-[#24332E] inline-flex items-center justify-center shrink-0">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-base font-medium overflow-x-auto no-scrollbar">
                        <MathText text={opt} />
                      </span>
                    </div>

                    {isAnswered && isRightOption && (
                      <CheckCircle2 className="w-5 h-5 text-[#0B6E52] dark:text-[#34D399] shrink-0" />
                    )}
                    {isAnswered && isSelected && !isRightOption && (
                      <XCircle className="w-5 h-5 text-[#C8473E] dark:text-[#FCA5A5] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div
                className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 animate-fade-up ${
                  isCorrect
                    ? 'border-[#B6DFCE] dark:border-[#1C4E3D] bg-[#EAF6F1] dark:bg-[#0E2920]'
                    : 'border-[#F2C0BC] dark:border-[#5E2522] bg-[#FDF0EF] dark:bg-[#2C1312]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1.5 text-[#09523D] dark:text-[#6EE7B7]">
                      <CheckCircle2 className="w-4 h-4" />
                      {t.quizCorrect}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[#992B24] dark:text-[#FCA5A5]">
                      <XCircle className="w-4 h-4" />
                      {t.quizWrong(OPTION_LETTERS[currentQuestion.correctIndex])}
                    </span>
                  )}
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <span className="text-[#0F1D18] dark:text-[#EFF4F2]">
                    <MathText text={currentQuestion.trickName} />
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#1A2B24] dark:text-[#DCE6E1] whitespace-pre-line">
                  <MathText text={currentQuestion.explanation} />
                </p>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  onAskInSolver(
                    dialect === 'badini'
                      ? `هیڤیە ڤێ پرسیارێ ب وردی بۆ من ڕۆهن بکە:\n${currentQuestion.prompt}`
                      : `تکایە ئەم پرسیارەم بە وردی بۆ ڕوون بکەرەوە:\n${currentQuestion.prompt}`,
                    currentQuestion.subject ?? selectedSubject,
                  )
                }
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer"
              >
                <span>{t.quizMoreInSolver}</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-2">
                {isAnswered && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(null);
                      setElapsedSec(0);
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3DF] dark:border-[#24332E] px-3.5 py-2 text-xs font-medium text-[#35463F] dark:text-[#C4D2CC] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.quizAgain}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={selectedSubject !== 'math' && (!isOnline || generating)}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
                >
                  <span>{t.quizNext}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
};
