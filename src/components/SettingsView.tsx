import React, { useState } from 'react';
import {
  Check,
  Loader2,
  Monitor,
  Moon,
  Share2,
  Sun,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { MATH_TRICKS, QUIZ_BANK } from '../data/curriculum';
import { UI_COPY } from '../data/i18n';
import { ContactCard } from './ContactCard';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { AppSettings, Dialect, SolveMode, ThemePreference } from '../types';
import { shareAppWithCard } from '../utils/shareCard';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  sessionCount: number;
  savedCount: number;
  onClearHistory: () => void;
  onResetQuizStats: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
}

const MODE_ORDER: SolveMode[] = ['fani', 'wazari', 'detailed'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  sessionCount,
  savedCount,
  onClearHistory,
  onResetQuizStats,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
}) => {
  const t = UI_COPY[settings.dialect];
  const isOnline = useOnlineStatus();
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmResetQuiz, setConfirmResetQuiz] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const handleShare = async () => {
    if (shareBusy) return;
    setShareBusy(true);
    try {
      const result = await shareAppWithCard(settings.dialect, t.brand);
      if (result === 'copied') {
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2200);
      }
    } finally {
      setShareBusy(false);
    }
  };

  const themes: Array<{
    id: ThemePreference;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'system', label: t.themeSystem, icon: Monitor },
    { id: 'light', label: t.themeLight, icon: Sun },
    { id: 'dark', label: t.themeDark, icon: Moon },
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-7">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#0B6E52] dark:text-[#34D399]">
            {t.settingsKicker}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1D18] dark:text-[#EFF4F2]">
            {t.settingsTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <PWAInstallButton
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              isIOS={isIOS}
              onInstall={onInstall}
              variant="card"
            />

            <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 space-y-6">
              <h3 className="font-display text-base font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
                {t.appearanceTitle}
              </h3>

              {/* Dialect Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-[#0F1D18] dark:text-[#EFF4F2]">
                    {t.dialectLabel}
                  </div>
                  <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.dialectDesc}</div>
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E8EEEB] dark:bg-[#15201C] border border-[#DCE3DF] dark:border-[#24332E] self-start sm:self-auto">
                  {(['sorani', 'badini'] as Dialect[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onUpdateSettings({ dialect: d })}
                      aria-pressed={settings.dialect === d}
                      className={`min-h-[34px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        settings.dialect === d
                          ? 'bg-[#0B6E52] dark:bg-[#16A377] text-white dark:text-[#052017]'
                          : 'text-[#44564F] dark:text-[#A8B9B2]'
                      }`}
                    >
                      {d === 'sorani' ? 'سۆرانی' : 'بادینی'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme */}
              <div className="space-y-2.5 pt-4 border-t border-[#ECF1EE] dark:border-[#1E2B26]">
                <div className="text-xs font-medium text-[#44564F] dark:text-[#A8B9B2]">
                  {t.themeLabel}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {themes.map((item) => {
                    const Icon = item.icon;
                    const active = settings.theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdateSettings({ theme: item.id })}
                        aria-pressed={active}
                        className={`min-h-[46px] rounded-xl border px-3 py-2 flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0B6E52] dark:border-[#16A377] bg-[#EAF6F1] dark:bg-[#0E2920] text-[#073B2C] dark:text-[#ECFDF5]'
                            : 'border-[#DCE3DF] dark:border-[#24332E] bg-[#F8FAF9] dark:bg-[#16211D] text-[#44564F] dark:text-[#A8B9B2]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font size */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#ECF1EE] dark:border-[#1E2B26]">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-[#0F1D18] dark:text-[#EFF4F2]">
                    {t.fontSizeLabel}
                  </div>
                  <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.fontSizeDesc}</div>
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E8EEEB] dark:bg-[#15201C] border border-[#DCE3DF] dark:border-[#24332E]">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ fontSize: 'normal' })}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.fontSize === 'normal'
                        ? 'bg-white dark:bg-[#0B110F] text-[#0B6E52] dark:text-[#34D399]'
                        : 'text-[#44564F] dark:text-[#A8B9B2]'
                    }`}
                  >
                    {t.fontNormal}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ fontSize: 'large' })}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.fontSize === 'large'
                        ? 'bg-white dark:bg-[#0B110F] text-[#0B6E52] dark:text-[#34D399]'
                        : 'text-[#44564F] dark:text-[#A8B9B2]'
                    }`}
                  >
                    {t.fontLarge}
                  </button>
                </div>
              </div>

              {/* Default Solve Mode */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#ECF1EE] dark:border-[#1E2B26]">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-[#0F1D18] dark:text-[#EFF4F2]">
                    {t.defaultModeLabel}
                  </div>
                  <div className="text-xs text-[#5E7169] dark:text-[#849890]">
                    {t.defaultModeDesc}
                  </div>
                </div>
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E8EEEB] dark:bg-[#15201C] border border-[#DCE3DF] dark:border-[#24332E] self-start sm:self-auto">
                  {MODE_ORDER.map((mId) => (
                    <button
                      key={mId}
                      type="button"
                      onClick={() => onUpdateSettings({ defaultMode: mId })}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        settings.defaultMode === mId
                          ? 'bg-white dark:bg-[#0B110F] text-[#0B6E52] dark:text-[#34D399]'
                          : 'text-[#44564F] dark:text-[#A8B9B2]'
                      }`}
                    >
                      {t.modes[mId].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quiz Timer */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#ECF1EE] dark:border-[#1E2B26]">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-[#0F1D18] dark:text-[#EFF4F2]">
                    {t.timerLabel}
                  </div>
                  <div className="text-xs text-[#5E7169] dark:text-[#849890]">{t.timerDesc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showTimer}
                  onClick={() => onUpdateSettings({ showTimer: !settings.showTimer })}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    settings.showTimer
                      ? 'bg-[#0B6E52] dark:bg-[#16A377]'
                      : 'bg-[#CBD5D0] dark:bg-[#2A3B35]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      settings.showTimer ? '-translate-x-6' : '-translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </section>

            {/* Single-tap automatic Share App (image + text together) */}
            <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#0F1D18] dark:text-[#EFF4F2] inline-flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-[#0B6E52] dark:text-[#34D399]" />
                  {t.shareTitle}
                </h3>
                <p className="text-xs text-[#5E7169] dark:text-[#849890]">{t.shareDesc}</p>
              </div>

              <div className="relative rounded-2xl overflow-hidden border border-[#DCE3DF] dark:border-[#24332E] aspect-[16/9] bg-[#0B221B]">
                <img
                  src="/og-share.jpg"
                  alt={t.brand}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,20,16,0.72),rgba(6,20,16,0.12))] flex items-center justify-center p-4">
                  <div className="rounded-2xl border border-[#34D399]/40 bg-[#071A15]/75 backdrop-blur-xs px-5 py-3.5 sm:px-7 sm:py-5 text-center space-y-1 max-w-[85%]">
                    <div className="font-display text-2xl sm:text-4xl font-bold text-white leading-none">
                      {t.brand}
                    </div>
                    <div className="text-[11px] sm:text-sm font-semibold text-[#A7F3D0]">
                      {settings.dialect === 'badini'
                        ? 'شیکارا بیرکاری، فیزیا و کیمیا'
                        : 'شیکاری بیرکاری، فیزیا و کیمیا'}
                    </div>
                    <div className="text-[10px] sm:text-xs text-[#E2ECE8]">
                      {settings.dialect === 'badini'
                        ? 'نڤیسین · وێنە · PDF · ڕۆهنکرنا گاڤ ب گاڤ'
                        : 'نووسین · وێنە · PDF · ڕوونکردنەوەی هەنگاو بە هەنگاو'}
                    </div>
                    <div dir="ltr" className="font-mono text-[10px] sm:text-[11px] font-semibold text-[#38BDF8] pt-0.5">
                      shikari-fani.vercel.app
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={shareBusy}
                onClick={() => void handleShare()}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-5 py-2.5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {shareBusy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.sharePreparing}</span>
                  </>
                ) : shareCopied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t.shareCopied}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>{t.shareButton}</span>
                  </>
                )}
              </button>
            </section>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
                  {t.offlineDataTitle}
                </h3>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isOnline
                      ? 'text-[#0B6E52] dark:text-[#34D399]'
                      : 'text-[#855306] dark:text-[#FCD34D]'
                  }`}
                >
                  {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                  {isOnline ? t.onlineStatus : t.offlineStatus}
                </span>
              </div>

              <dl className="divide-y divide-[#ECF1EE] dark:divide-[#1E2B26] text-sm">
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#44564F] dark:text-[#A8B9B2]">{t.offlineTricksRow}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2]">
                    {MATH_TRICKS.length}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#44564F] dark:text-[#A8B9B2]">{t.offlineQuizRow}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2]">
                    {QUIZ_BANK.length}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#44564F] dark:text-[#A8B9B2]">{t.savedChatsRow}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2]">
                    {sessionCount}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="text-[#44564F] dark:text-[#A8B9B2]">{t.savedMarksRow}</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#0F1D18] dark:text-[#EFF4F2]">
                    {savedCount}
                  </dd>
                </div>
              </dl>

              <div className="pt-2 space-y-2.5">
                {!confirmClearHistory ? (
                  <button
                    type="button"
                    disabled={sessionCount === 0}
                    onClick={() => setConfirmClearHistory(true)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#DCE3DF] dark:border-[#24332E] px-4 py-2 text-xs font-semibold text-[#992B24] dark:text-[#FCA5A5] hover:bg-[#FDF0EF] dark:hover:bg-[#2C1312] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t.clearHistory}
                  </button>
                ) : (
                  <div className="rounded-xl border border-[#F2C0BC] dark:border-[#5E2522] bg-[#FDF0EF] dark:bg-[#2C1312] p-3 space-y-2.5">
                    <p className="text-xs text-[#992B24] dark:text-[#FCA5A5]">
                      {t.clearHistoryConfirm}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClearHistory();
                          setConfirmClearHistory(false);
                        }}
                        className="flex-1 min-h-[36px] rounded-lg bg-[#992B24] text-white text-xs font-semibold cursor-pointer"
                      >
                        {t.confirmYes}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(false)}
                        className="flex-1 min-h-[36px] rounded-lg bg-white dark:bg-[#121B18] border border-[#DCE3DF] dark:border-[#24332E] text-xs font-medium text-[#0F1D18] dark:text-[#EFF4F2] cursor-pointer"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  </div>
                )}

                {!confirmResetQuiz ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetQuiz(true)}
                    className="w-full min-h-[40px] rounded-xl px-4 py-2 text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] hover:bg-[#ECF1EE] dark:hover:bg-[#192521] transition-colors cursor-pointer"
                  >
                    {t.resetQuiz}
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetQuizStats();
                        setConfirmResetQuiz(false);
                      }}
                      className="flex-1 min-h-[36px] rounded-lg bg-[#0F1D18] dark:bg-[#EFF4F2] text-white dark:text-[#0B110F] text-xs font-semibold cursor-pointer"
                    >
                      {t.confirmYes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetQuiz(false)}
                      className="flex-1 min-h-[36px] rounded-lg border border-[#DCE3DF] dark:border-[#24332E] text-xs font-medium text-[#44564F] dark:text-[#A8B9B2] cursor-pointer"
                    >
                      {t.no}
                    </button>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-[#DCE3DF] dark:border-[#24332E] bg-white dark:bg-[#121B18] p-5 sm:p-6 space-y-2">
              <h3 className="font-display text-sm font-bold text-[#0F1D18] dark:text-[#EFF4F2]">
                {t.aboutTitle}
              </h3>
              <p className="text-xs leading-relaxed text-[#44564F] dark:text-[#A8B9B2]">
                {t.aboutBody}
              </p>
              <ContactCard />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
