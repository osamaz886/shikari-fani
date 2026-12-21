import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { QuizView } from './components/QuizView';
import { SavedView } from './components/SavedView';
import { SettingsView } from './components/SettingsView';
import { SolverView } from './components/SolverView';
import { TopNav } from './components/TopNav';
import { TricksLibraryView } from './components/TricksLibraryView';
import { SUBJECT_MAP } from './data/i18n';
import { useLocalStorage } from './hooks/useLocalStorage';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  AppSettings,
  ChatSession,
  Dialect,
  QuizStats,
  SavedSolution,
  SolveMode,
  SubjectId,
  TabId,
} from './types';

const VALID_TABS: TabId[] = ['solver', 'tricks', 'quiz', 'saved', 'settings'];

function getInitialTab(): TabId {
  const hash = window.location.hash.replace('#', '') as TabId;
  return VALID_TABS.includes(hash) ? hash : 'solver';
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  fontSize: 'normal',
  defaultMode: 'fani',
  defaultSubject: 'general',
  dialect: 'sorani',
  showTimer: true,
};

const DEFAULT_STATS: QuizStats = {
  answered: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [storedSettings, setSettings] = useLocalStorage<AppSettings>(
    'shikari_fani_settings_v1',
    DEFAULT_SETTINGS,
  );
  // Merge defaults so older saved localStorage records always have valid dialect & defaultSubject
  const mergedSettings: AppSettings = { ...DEFAULT_SETTINGS, ...storedSettings };
  const settings: AppSettings = {
    ...mergedSettings,
    defaultSubject: mergedSettings.defaultSubject in SUBJECT_MAP ? mergedSettings.defaultSubject : 'general',
  };
  const dialect: Dialect = settings.dialect === 'badini' ? 'badini' : 'sorani';

  const [sessions, setSessions] = useLocalStorage<ChatSession[]>('shikari_fani_sessions_v1', []);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<SolveMode>(settings.defaultMode);
  const [subject, setSubject] = useState<SubjectId>(settings.defaultSubject);
  const [savedSolutions, setSavedSolutions] = useLocalStorage<SavedSolution[]>(
    'shikari_fani_saved_v1',
    [],
  );
  const [bookmarkedTrickIds, setBookmarkedTrickIds] = useLocalStorage<string[]>(
    'shikari_fani_tricks_v1',
    [],
  );
  const [quizStats, setQuizStats] = useLocalStorage<QuizStats>(
    'shikari_fani_quiz_stats_v1',
    DEFAULT_STATS,
  );
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [updateHandler, setUpdateHandler] = useState<(() => Promise<void>) | null>(null);
  const [isDark, setIsDark] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', dark ? '#0B110F' : '#0B6E52');
      }
    };
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('text-comfort-lg', settings.fontSize === 'large');
  }, [settings.fontSize]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as TabId;
      if (VALID_TABS.includes(hash)) {
        setActiveTab(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ updateSW?: (reload?: boolean) => Promise<void> }>).detail;
      if (detail?.updateSW) {
        const fn = detail.updateSW;
        setUpdateHandler(() => () => fn(true));
      }
    };
    window.addEventListener('pwa-update-available', onUpdate);
    return () => window.removeEventListener('pwa-update-available', onUpdate);
  }, []);

  const handleSelectTab = useCallback((tab: TabId) => {
    setActiveTab(tab);
    setHistoryDrawerOpen(false);
    if (window.location.hash !== `#${tab}`) {
      window.history.replaceState(null, '', `#${tab}`);
    }
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveSessionId(null);
    setMode(settings.defaultMode);
    setSubject(settings.defaultSubject);
  }, [settings.defaultMode, settings.defaultSubject]);

  const handleDeleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setActiveSessionId((cur) => (cur === id ? null : cur));
    },
    [setSessions],
  );

  const handleToggleSaveSolution = useCallback(
    (item: Omit<SavedSolution, 'id' | 'savedAt'>, matchKey: string) => {
      setSavedSolutions((prev) => {
        const idx = prev.findIndex(
          (s) => `${s.question.trim().slice(0, 120)}::${s.answer.trim().slice(0, 120)}` === matchKey,
        );
        if (idx !== -1) {
          return prev.filter((_, i) => i !== idx);
        }
        return [
          {
            ...item,
            id: `sv-${Date.now()}`,
            savedAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [setSavedSolutions],
  );

  const handleToggleBookmarkTrick = useCallback(
    (id: string) => {
      setBookmarkedTrickIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev],
      );
    },
    [setBookmarkedTrickIds],
  );

  const handlePracticeInSolver = useCallback(
    (query: string, targetSubject?: SubjectId) => {
      setActiveSessionId(null);
      if (targetSubject) setSubject(targetSubject);
      setPendingPrompt(query);
      handleSelectTab('solver');
    },
    [handleSelectTab],
  );

  const handleRecordQuizAnswer = useCallback(
    (isCorrect: boolean) => {
      setQuizStats((prev) => {
        const nextStreak = isCorrect ? prev.streak + 1 : 0;
        return {
          answered: prev.answered + 1,
          correct: prev.correct + (isCorrect ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      });
    },
    [setQuizStats],
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...patch }));
      if (patch.defaultMode) setMode(patch.defaultMode);
      if (patch.defaultSubject) setSubject(patch.defaultSubject);
    },
    [setSettings],
  );

  const handleDialectChange = useCallback(
    (next: Dialect) => {
      setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, dialect: next }));
    },
    [setSettings],
  );

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, theme: isDark ? 'light' : 'dark' }));
  }, [isDark, setSettings]);

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#F6F8F7] text-[#0F1D18] dark:bg-[#0B110F] dark:text-[#EFF4F2]">
      <TopNav
        dialect={dialect}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onNewChat={handleNewChat}
        onOpenHistory={() => setHistoryDrawerOpen(true)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstall={install}
      />

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === 'solver' && (
          <SolverView
            dialect={dialect}
            onDialectChange={handleDialectChange}
            subject={subject}
            onSubjectChange={setSubject}
            sessions={sessions}
            activeSessionId={activeSessionId}
            mode={mode}
            onModeChange={setMode}
            onSelectSession={setActiveSessionId}
            onNewChat={handleNewChat}
            onDeleteSession={handleDeleteSession}
            onUpdateSessions={setSessions}
            savedSolutions={savedSolutions}
            onToggleSaveSolution={handleToggleSaveSolution}
            historyDrawerOpen={historyDrawerOpen}
            onOpenHistoryDrawer={() => setHistoryDrawerOpen(true)}
            onCloseHistoryDrawer={() => setHistoryDrawerOpen(false)}
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
            pendingPrompt={pendingPrompt}
            onConsumePendingPrompt={() => setPendingPrompt(null)}
          />
        )}

        {activeTab === 'tricks' && (
          <TricksLibraryView
            dialect={dialect}
            bookmarkedTrickIds={bookmarkedTrickIds}
            onToggleBookmarkTrick={handleToggleBookmarkTrick}
            onPracticeInSolver={(q) => handlePracticeInSolver(q, 'math')}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            dialect={dialect}
            stats={quizStats}
            showTimer={settings.showTimer}
            onRecordAnswer={handleRecordQuizAnswer}
            onAskInSolver={handlePracticeInSolver}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            dialect={dialect}
            savedSolutions={savedSolutions}
            bookmarkedTrickIds={bookmarkedTrickIds}
            onDeleteSolution={(id) =>
              setSavedSolutions((prev) => prev.filter((s) => s.id !== id))
            }
            onRemoveTrickBookmark={handleToggleBookmarkTrick}
            onNavigate={handleSelectTab}
            onPracticeInSolver={(q) => handlePracticeInSolver(q, 'math')}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            sessionCount={sessions.length}
            savedCount={savedSolutions.length + bookmarkedTrickIds.length}
            onClearHistory={() => {
              setSessions([]);
              setActiveSessionId(null);
            }}
            onResetQuizStats={() => setQuizStats(DEFAULT_STATS)}
            isInstallable={isInstallable}
            isInstalled={isInstalled}
            isIOS={isIOS}
            onInstall={install}
          />
        )}
      </main>

      <BottomNav dialect={dialect} activeTab={activeTab} onSelectTab={handleSelectTab} />

      <OfflineIndicator
        dialect={dialect}
        updateAvailable={Boolean(updateHandler)}
        onUpdate={() => {
          void updateHandler?.();
        }}
        onDismissUpdate={() => setUpdateHandler(null)}
      />
    </div>
  );
}
