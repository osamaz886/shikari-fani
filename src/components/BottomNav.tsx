import React from 'react';
import { Bookmark, BookOpen, Calculator, CheckSquare, Settings } from 'lucide-react';
import { UI_COPY } from '../data/i18n';
import type { Dialect, TabId } from '../types';

interface BottomNavProps {
  dialect: Dialect;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const TABS: Array<{ id: TabId; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'solver', icon: Calculator },
  { id: 'tricks', icon: BookOpen },
  { id: 'quiz', icon: CheckSquare },
  { id: 'saved', icon: Bookmark },
  { id: 'settings', icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({ dialect, activeTab, onSelectTab }) => {
  const t = UI_COPY[dialect];

  return (
    <nav
      aria-label={t.brand}
      className="md:hidden shrink-0 z-30 border-t border-[#DCE3DF] dark:border-[#24332E] bg-white/95 dark:bg-[#0B110F]/95 backdrop-blur-md pb-safe"
    >
      <div className="grid grid-cols-5 h-[52px]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active
                  ? 'text-[#0B6E52] dark:text-[#34D399]'
                  : 'text-[#5E7169] dark:text-[#849890]'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[#0B6E52] dark:bg-[#34D399]" />
              )}
              <Icon className="w-[19px] h-[19px]" />
              <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                {t.nav[tab.id]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
