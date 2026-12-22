import React, { useState } from 'react';
import { Check, PanelRight, Plus, Share2 } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import type { Dialect, TabId } from '../types';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  dialect: Dialect;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onNewChat: () => void;
  onOpenHistory: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => Promise<boolean>;
}

const APP_URL = 'https://shikari-fani.vercel.app';

const TAB_ORDER: TabId[] = ['solver', 'tricks', 'quiz', 'saved', 'settings'];

export const TopNav: React.FC<TopNavProps> = ({
  dialect,
  activeTab,
  onSelectTab,
  onNewChat,
  onOpenHistory,
  isInstallable,
  isInstalled,
  isIOS,
  onInstall,
}) => {
  const t = UI_COPY[dialect];
  const showInstallInHeader = !isInstalled;
  const [copied, setCopied] = useState(false);

  const shareApp = async () => {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: t.brand, url: APP_URL });
      } else {
        await navigator.clipboard.writeText(APP_URL);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // the user closed the share sheet, or copying is not allowed
    }
  };

  const shareButton = (
    <button
      type="button"
      onClick={() => void shareApp()}
      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#0B6E52] dark:text-[#34D399] active:bg-[#ECF1EE] dark:active:bg-[#192521] cursor-pointer"
      aria-label={t.shareButton}
      title={t.shareButton}
    >
      {copied ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
    </button>
  );

  return (
    <header className="shrink-0 z-30 border-b border-[#DCE3DF] dark:border-[#24332E] bg-white/90 dark:bg-[#0B110F]/90 backdrop-blur-md">
      {/* Desktop 3-zone contract */}
      <div className="hidden md:flex items-center justify-between gap-8 h-15 px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('solver')}
          className="inline-flex items-center gap-2.5 text-base font-display font-bold tracking-tight text-[#0F1D18] dark:text-[#EFF4F2] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E52] rounded-lg"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span>{t.brand}</span>
        </button>

        <nav className="flex items-center gap-7 h-full" aria-label={t.brand}>
          {TAB_ORDER.map((id) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:text-[#0B6E52] ${
                  active
                    ? 'text-[#0B6E52] dark:text-[#34D399]'
                    : 'text-[#44564F] dark:text-[#A8B9B2] hover:text-[#0F1D18] dark:hover:text-[#EFF4F2]'
                }`}
              >
                {t.nav[id]}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#0B6E52] dark:bg-[#34D399] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {shareButton}
          {showInstallInHeader ? (
            <PWAInstallButton
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              isIOS={isIOS}
              onInstall={onInstall}
              variant="header"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                onSelectTab('solver');
                onNewChat();
              }}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E52] hover:bg-[#085841] dark:bg-[#16A377] dark:hover:bg-[#1CB988] text-white dark:text-[#052017] px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.newQuestion}</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Mobile Top Bar (48px) */}
      <div className="flex md:hidden items-center justify-between h-12 px-2.5">
        <div className="w-[88px] flex items-center justify-start">
          {activeTab === 'solver' ? (
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#35463F] dark:text-[#C4D2CC] active:bg-[#ECF1EE] dark:active:bg-[#192521]"
              aria-label={t.history}
            >
              <PanelRight className="w-5 h-5" />
            </button>
          ) : (
            <span className="ps-1.5">
              <BrandMark className="w-6 h-6" />
            </span>
          )}
        </div>

        <h1 className="text-[15px] font-display font-bold text-[#0F1D18] dark:text-[#EFF4F2] truncate px-2">
          {t.mobileTitle[activeTab]}
        </h1>

        <div className="min-w-[88px] flex items-center justify-end">
          {shareButton}
          {showInstallInHeader ? (
            <PWAInstallButton
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              isIOS={isIOS}
              onInstall={onInstall}
              variant="compact"
            />
          ) : activeTab === 'solver' ? (
            <button
              type="button"
              onClick={onNewChat}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#0B6E52] dark:text-[#34D399] active:bg-[#ECF1EE] dark:active:bg-[#192521]"
              aria-label={t.newQuestion}
            >
              <Plus className="w-5 h-5" />
            </button>
          ) : (
            <span className="w-11" aria-hidden="true" />
          )}
        </div>
      </div>
    </header>
  );
};
